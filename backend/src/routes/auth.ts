import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { getPool, sql } from '../db';
import { AuthRequest, optionalAuth, requireRole, signToken, UserRole } from '../middleware/auth';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req, res: Response) => {
  try {
    const {
      fullName,
      email,
      phoneNumber,
      password,
      role = 'Buyer',
      region,
      taluk,
      village,
      pincode,
    } = req.body;

    if (!fullName || !phoneNumber || !password || !region || !taluk || !village || !pincode) {
      res.status(400).json({ error: 'All required fields (fullName, phoneNumber, password, region, taluk, village, pincode) must be provided.' });
      return;
    }

    const allowedRegisterRoles: UserRole[] = ['Buyer', 'Seller'];
    const safeRole: UserRole = allowedRegisterRoles.includes(role) ? role : 'Buyer';

    const pool = await getPool();
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.request()
      .input('FullName', sql.NVarChar(150), fullName)
      .input('Email', sql.NVarChar(150), email || null)
      .input('PhoneNumber', sql.NVarChar(20), phoneNumber)
      .input('PasswordHash', sql.NVarChar(255), passwordHash)
      .input('Role', sql.NVarChar(20), safeRole)
      .input('Region', sql.NVarChar(100), region)
      .input('Taluk', sql.NVarChar(100), taluk)
      .input('Village', sql.NVarChar(120), village)
      .input('Pincode', sql.NVarChar(10), pincode)
      .query(`
        INSERT INTO dbo.Users (FullName, Email, PhoneNumber, PasswordHash, Role, Region, Taluk, Village, Pincode)
        OUTPUT INSERTED.UserId, INSERTED.FullName, INSERTED.PhoneNumber, INSERTED.Role, INSERTED.RatingScore
        VALUES (@FullName, @Email, @PhoneNumber, @PasswordHash, @Role, @Region, @Taluk, @Village, @Pincode);
      `);

    const userRow = result.recordset[0];
    const token = signToken({
      userId: userRow.UserId,
      fullName: userRow.FullName,
      phoneNumber: userRow.PhoneNumber,
      role: userRow.Role,
      ratingScore: Number(userRow.RatingScore),
    });

    res.status(201).json({ user: userRow, token });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Registration failed';
    res.status(500).json({ error: message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res: Response) => {
  try {
    const { phoneNumber, password } = req.body;
    if (!phoneNumber || !password) {
      res.status(400).json({ error: 'phoneNumber and password are required.' });
      return;
    }

    const pool = await getPool();
    const result = await pool.request()
      .input('PhoneNumber', sql.NVarChar(20), phoneNumber)
      .query(`
        SELECT UserId, FullName, PhoneNumber, PasswordHash, Role, RatingScore, Region, Taluk, Village, Pincode, IsActive
        FROM dbo.Users
        WHERE PhoneNumber = @PhoneNumber;
      `);

    const user = result.recordset[0];
    if (!user || !user.IsActive) {
      res.status(401).json({ error: 'Invalid credentials or inactive account.' });
      return;
    }

    const valid = await bcrypt.compare(password, user.PasswordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const token = signToken({
      userId: user.UserId,
      fullName: user.FullName,
      phoneNumber: user.PhoneNumber,
      role: user.Role,
      ratingScore: Number(user.RatingScore),
    });

    res.json({
      token,
      user: {
        userId: user.UserId,
        fullName: user.FullName,
        phoneNumber: user.PhoneNumber,
        role: user.Role,
        ratingScore: Number(user.RatingScore),
        region: user.Region,
        taluk: user.Taluk,
        village: user.Village,
        pincode: user.Pincode,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Login failed';
    res.status(500).json({ error: message });
  }
});

// GET /api/auth/me
router.get('/me', optionalAuth, (req: AuthRequest, res: Response) => {
  if (!req.user) {
    res.json({ user: { role: 'Guest', fullName: 'Guest Visitor' } });
    return;
  }
  res.json({ user: req.user });
});

// POST /api/auth/push-subscribe
router.post('/push-subscribe', requireRole('Buyer', 'Seller', 'Admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { endpoint, keys, pushToken } = req.body;
    const pool = await getPool();
    await pool.request()
      .input('UserId', sql.Int, req.user!.userId)
      .input('PushEndpoint', sql.NVarChar(500), endpoint || null)
      .input('PushP256dh', sql.NVarChar(255), keys?.p256dh || null)
      .input('PushAuth', sql.NVarChar(255), keys?.auth || null)
      .input('PushToken', sql.NVarChar(255), pushToken || null)
      .query(`
        UPDATE dbo.Users
        SET PushEndpoint = @PushEndpoint,
            PushP256dh = @PushP256dh,
            PushAuth = @PushAuth,
            PushToken = COALESCE(@PushToken, PushToken),
            UpdatedAt = SYSUTCDATETIME()
        WHERE UserId = @UserId;
      `);

    res.json({ success: true, message: 'Web Push subscription saved to SQL Server.' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to save push subscription';
    res.status(500).json({ error: message });
  }
});

export default router;
