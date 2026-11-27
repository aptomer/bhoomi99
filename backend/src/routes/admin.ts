import { Router, Response } from 'express';
import webpush from 'web-push';
import { getPool, sql } from '../db';
import { AuthRequest, requireRole } from '../middleware/auth';

const router = Router();

if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:admin@bhoomi99.in',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

// GET /api/admin/users (Registered Users & Geographic Breakdown + Rating Filter)
router.get('/users', requireRole('Admin'), async (req: AuthRequest, res: Response) => {
  try {
    const minRating = Number(req.query.minRating ?? 0);
    const maxRating = Number(req.query.maxRating ?? 5);
    const roleFilter = req.query.role ? String(req.query.role) : null;

    const pool = await getPool();
    const request = pool.request()
      .input('MinRating', sql.Decimal(3, 2), minRating)
      .input('MaxRating', sql.Decimal(3, 2), maxRating);

    let where = 'WHERE RatingScore >= @MinRating AND RatingScore <= @MaxRating';
    if (roleFilter && roleFilter !== 'All') {
      where += ' AND Role = @Role';
      request.input('Role', sql.NVarChar(20), roleFilter);
    }

    const result = await request.query(`
      SELECT UserId, FullName, Email, PhoneNumber, Role, RatingScore,
             Region, Taluk, Village, Pincode,
             CASE WHEN PushEndpoint IS NOT NULL OR PushToken IS NOT NULL THEN 1 ELSE 0 END AS HasPushSubscription,
             IsActive, CreatedAt
      FROM dbo.Users
      ${where}
      ORDER BY RatingScore DESC, CreatedAt DESC;
    `);

    res.json({ users: result.recordset });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch users';
    res.status(500).json({ error: message });
  }
});

// GET /api/admin/analytics/clicks (Hourly, Daily, and Weekly Click Metrics)
router.get('/analytics/clicks', requireRole('Admin'), async (req: AuthRequest, res: Response) => {
  try {
    const propertyId = req.query.propertyId ? parseInt(String(req.query.propertyId), 10) : null;
    const pool = await getPool();

    const result = await pool.request()
      .input('PropertyId', sql.Int, propertyId)
      .execute('dbo.sp_GetPropertyClickAnalytics');

    const recordsets = result.recordsets as unknown as Array<Array<Record<string, unknown>>>;
    res.json({
      hourly: recordsets[0] || [],
      daily: recordsets[1] || [],
      weekly: recordsets[2] || [],
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load click analytics';
    res.status(500).json({ error: message });
  }
});

// POST /api/admin/notifications/send (Rating-Based Push Notification Dispatch)
router.post('/notifications/send', requireRole('Admin'), async (req: AuthRequest, res: Response) => {
  try {
    const {
      minRating = 0,
      maxRating = 5,
      targetRole = null,
      individualUserId = null,
      title,
      body,
    } = req.body;

    if (!title || !body) {
      res.status(400).json({ error: 'Notification title and body are required.' });
      return;
    }

    const pool = await getPool();

    // 1. Fetch matching users with Web Push endpoints for live dispatch
    const targetsRes = await pool.request()
      .input('MinRating', sql.Decimal(3, 2), Number(minRating))
      .input('MaxRating', sql.Decimal(3, 2), Number(maxRating))
      .input('TargetRole', sql.NVarChar(20), targetRole || null)
      .input('IndividualUserId', sql.Int, individualUserId ? Number(individualUserId) : null)
      .query(`
        SELECT UserId, FullName, PushEndpoint, PushP256dh, PushAuth
        FROM dbo.Users
        WHERE IsActive = 1
          AND Role <> N'Admin'
          AND (@IndividualUserId IS NULL OR UserId = @IndividualUserId)
          AND (@TargetRole IS NULL OR Role = @TargetRole)
          AND RatingScore >= @MinRating
          AND RatingScore <= @MaxRating;
      `);

    // 2. Attempt Web Push delivery for subscribed browsers if VAPID keys are configured
    if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
      for (const target of targetsRes.recordset) {
        if (target.PushEndpoint && target.PushP256dh && target.PushAuth) {
          try {
            await webpush.sendNotification(
              {
                endpoint: target.PushEndpoint,
                keys: { p256dh: target.PushP256dh, auth: target.PushAuth },
              },
              JSON.stringify({ title, body })
            );
          } catch (pushErr) {
            console.warn(`Web Push failed for UserId ${target.UserId}:`, pushErr);
          }
        }
      }
    }

    // 3. Persist audit log in SQL Server via Stored Procedure
    const spRes = await pool.request()
      .input('SenderAdminId', sql.Int, req.user!.userId)
      .input('MinRating', sql.Decimal(3, 2), Number(minRating))
      .input('MaxRating', sql.Decimal(3, 2), Number(maxRating))
      .input('TargetRole', sql.NVarChar(20), targetRole || null)
      .input('IndividualUserId', sql.Int, individualUserId ? Number(individualUserId) : null)
      .input('Title', sql.NVarChar(200), title)
      .input('Body', sql.NVarChar(1000), body)
      .execute('dbo.sp_SendRatingBasedPushNotifications');

    res.json({
      success: true,
      dispatchedCount: spRes.recordset[0]?.NotificationsDispatched || 0,
      ratingFilterUsed: spRes.recordset[0]?.RatingFilterUsed || '',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to send push notifications';
    res.status(500).json({ error: message });
  }
});

// GET /api/admin/notifications (Push Notification Delivery Logs)
router.get('/notifications', requireRole('Admin'), async (_req: AuthRequest, res: Response) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT TOP 100
             pn.NotificationId,
             pn.TargetUserId,
             u.FullName AS TargetUserName,
             u.RatingScore AS TargetUserRating,
             u.Region,
             u.Taluk,
             pn.RatingFilterUsed,
             pn.Title,
             pn.Body,
             pn.SentAt,
             pn.DeliveryStatus
      FROM dbo.PushNotifications pn
      INNER JOIN dbo.Users u ON u.UserId = pn.TargetUserId
      ORDER BY pn.SentAt DESC;
    `);
    res.json({ notifications: result.recordset });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load notification logs';
    res.status(500).json({ error: message });
  }
});

export default router;
