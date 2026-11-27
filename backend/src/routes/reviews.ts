import { Router, Response } from 'express';
import { getPool, sql } from '../db';
import { AuthRequest, requireRole } from '../middleware/auth';

const router = Router();

// POST /api/reviews (Buyer / Seller / Admin - Gated for Guests)
router.post('/', requireRole('Buyer', 'Seller', 'Admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { propertyId, rating, reviewText, isLordReview = false } = req.body;
    const propIdNum = parseInt(propertyId, 10);
    const ratingNum = parseInt(rating, 10);

    if (Number.isNaN(propIdNum) || Number.isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      res.status(400).json({ error: 'Valid propertyId and rating (1-5) are required.' });
      return;
    }

    const pool = await getPool();
    await pool.request()
      .input('PropertyId', sql.Int, propIdNum)
      .input('ReviewerId', sql.Int, req.user!.userId)
      .input('Rating', sql.TinyInt, ratingNum)
      .input('ReviewText', sql.NVarChar(1000), reviewText || '')
      .input('IsLordReview', sql.Bit, isLordReview ? 1 : 0)
      .execute('dbo.sp_AddPropertyReview');

    res.status(201).json({
      success: true,
      message: isLordReview ? 'Lord Review (+) submitted successfully.' : 'Review submitted successfully.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to submit review';
    res.status(500).json({ error: message });
  }
});

export default router;
