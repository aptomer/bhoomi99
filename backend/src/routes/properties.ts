import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { getPool, sql } from '../db';
import { AuthRequest, optionalAuth, requireRole } from '../middleware/auth';

const router = Router();

const uploadDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    cb(null, safeName);
  },
});
const upload = multer({ storage, limits: { fileSize: 15 * 1024 * 1024 } });

// Helper: Convert input unit (sqft | gunta | acre) to SqFt
// 1 Gunta = 1,089 Sq. Ft. | 1 Acre = 40 Guntas = 43,560 Sq. Ft.
function toSqFt(areaValue: number, unit: string): number {
  const normalized = (unit || 'sqft').toLowerCase();
  if (normalized === 'gunta' || normalized === 'guntas') return areaValue * 1089;
  if (normalized === 'acre' || normalized === 'acres') return areaValue * 43560;
  return areaValue;
}

// GET /api/properties (Public / Guest + Buyer + Seller)
router.get('/', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const {
      region,
      taluk,
      village,
      pincode,
      propertyType,
      highlightedOnly,
      maxPrice,
      search,
    } = req.query;

    const pool = await getPool();
    const request = pool.request();

    let where = "WHERE Status = N'Active'";
    if (region) {
      where += ' AND Region = @Region';
      request.input('Region', sql.NVarChar(100), String(region));
    }
    if (taluk) {
      where += ' AND Taluk = @Taluk';
      request.input('Taluk', sql.NVarChar(100), String(taluk));
    }
    if (village) {
      where += ' AND Village LIKE @Village';
      request.input('Village', sql.NVarChar(120), `%${String(village)}%`);
    }
    if (pincode) {
      where += ' AND Pincode = @Pincode';
      request.input('Pincode', sql.NVarChar(10), String(pincode));
    }
    if (propertyType) {
      where += ' AND PropertyType = @PropertyType';
      request.input('PropertyType', sql.NVarChar(50), String(propertyType));
    }
    if (highlightedOnly === 'true') {
      where += ' AND IsHighlighted = 1';
    }
    if (maxPrice && !Number.isNaN(Number(maxPrice))) {
      where += ' AND QuotedPrice <= @MaxPrice';
      request.input('MaxPrice', sql.Decimal(18, 2), Number(maxPrice));
    }
    if (search) {
      where += ' AND (Title LIKE @Search OR Village LIKE @Search OR Taluk LIKE @Search OR SurveyNumber LIKE @Search)';
      request.input('Search', sql.NVarChar(250), `%${String(search)}%`);
    }

    const result = await request.query(`
      SELECT *
      FROM dbo.vw_PropertyListingSummary
      ${where}
      ORDER BY IsHighlighted DESC, PropertyRating DESC, CreatedAt DESC;
    `);

    res.json({ properties: result.recordset });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch properties';
    res.status(500).json({ error: message });
  }
});

// GET /api/properties/:id (Rich detail view with media, documents, reviews)
router.get('/:id', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const propertyId = parseInt(req.params.id, 10);
    if (Number.isNaN(propertyId)) {
      res.status(400).json({ error: 'Invalid property ID' });
      return;
    }

    const pool = await getPool();
    const propRes = await pool.request()
      .input('PropertyId', sql.Int, propertyId)
      .query('SELECT * FROM dbo.vw_PropertyListingSummary WHERE PropertyId = @PropertyId;');

    if (propRes.recordset.length === 0) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    const [mediaRes, docsRes, reviewsRes] = await Promise.all([
      pool.request().input('PropertyId', sql.Int, propertyId)
        .query('SELECT MediaId, MediaType, FileUrl, Caption, IsPrimary FROM dbo.PropertyMedia WHERE PropertyId = @PropertyId ORDER BY IsPrimary DESC, MediaId ASC;'),
      pool.request().input('PropertyId', sql.Int, propertyId)
        .query('SELECT DocumentId, DocumentType, FileName, VerificationStatus, UploadedAt FROM dbo.PropertyDocuments WHERE PropertyId = @PropertyId;'),
      pool.request().input('PropertyId', sql.Int, propertyId)
        .query(`
          SELECT pr.ReviewId, pr.Rating, pr.ReviewText, pr.IsLordReview, pr.PlusMark, pr.CreatedAt, u.FullName AS ReviewerName, u.RatingScore AS ReviewerRating
          FROM dbo.PropertyReviews pr
          INNER JOIN dbo.Users u ON u.UserId = pr.ReviewerId
          WHERE pr.PropertyId = @PropertyId
          ORDER BY pr.IsLordReview DESC, pr.CreatedAt DESC;
        `),
    ]);

    res.json({
      property: propRes.recordset[0],
      media: mediaRes.recordset,
      documents: docsRes.recordset,
      reviews: reviewsRes.recordset,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch property details';
    res.status(500).json({ error: message });
  }
});

// POST /api/properties/:id/click (Track property click for hourly/daily/weekly analytics)
router.post('/:id/click', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const propertyId = parseInt(req.params.id, 10);
    if (Number.isNaN(propertyId)) {
      res.status(400).json({ error: 'Invalid property ID' });
      return;
    }

    const pool = await getPool();
    await pool.request()
      .input('PropertyId', sql.Int, propertyId)
      .input('UserId', sql.Int, req.user ? req.user.userId : null)
      .input('SessionId', sql.NVarChar(100), req.body?.sessionId || req.ip || null)
      .execute('dbo.sp_RecordPropertyClick');

    res.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to record click';
    res.status(500).json({ error: message });
  }
});

// POST /api/properties (Seller/Admin: Create Property Listing)
router.post('/', requireRole('Seller', 'Admin'), async (req: AuthRequest, res: Response) => {
  try {
    const {
      title,
      titleKn,
      propertyType = 'Agricultural',
      quotedPrice,
      areaValue,
      areaUnit = 'sqft',
      region,
      taluk,
      village,
      pincode,
      surveyNumber,
      latitude,
      longitude,
      rtcFlag = false,
      mutationFlag = false,
      familyTreeFlag = false,
      nonAgriESwathuFlag = false,
      houseNumber = null,
      borderTreesInfo = null,
      agriculturalNotes = null,
      photoUrls = [],
    } = req.body;

    const areaSqFt = toSqFt(Number(areaValue), areaUnit);
    if (!title || !quotedPrice || areaSqFt <= 0 || !region || !taluk || !village || !pincode) {
      res.status(400).json({ error: 'Missing required property fields or invalid area/price.' });
      return;
    }

    const pool = await getPool();
    const insertRes = await pool.request()
      .input('SellerId', sql.Int, req.user!.userId)
      .input('Title', sql.NVarChar(250), title)
      .input('TitleKn', sql.NVarChar(250), titleKn || null)
      .input('PropertyType', sql.NVarChar(50), propertyType)
      .input('QuotedPrice', sql.Decimal(18, 2), Number(quotedPrice))
      .input('AreaSqFt', sql.Decimal(18, 2), areaSqFt)
      .input('Region', sql.NVarChar(100), region)
      .input('Taluk', sql.NVarChar(100), taluk)
      .input('Village', sql.NVarChar(120), village)
      .input('Pincode', sql.NVarChar(10), pincode)
      .input('SurveyNumber', sql.NVarChar(60), surveyNumber || null)
      .input('Latitude', sql.Decimal(10, 7), Number(latitude || 14.2812))
      .input('Longitude', sql.Decimal(10, 7), Number(longitude || 74.4439))
      .input('RtcFlag', sql.Bit, rtcFlag ? 1 : 0)
      .input('MutationFlag', sql.Bit, mutationFlag ? 1 : 0)
      .input('FamilyTreeFlag', sql.Bit, familyTreeFlag ? 1 : 0)
      .input('NonAgriESwathuFlag', sql.Bit, nonAgriESwathuFlag ? 1 : 0)
      .input('HouseNumber', sql.NVarChar(60), houseNumber || null)
      .input('BorderTreesInfo', sql.NVarChar(500), borderTreesInfo || null)
      .input('AgriculturalNotes', sql.NVarChar(sql.MAX), agriculturalNotes || null)
      .query(`
        INSERT INTO dbo.Properties (
          SellerId, Title, TitleKn, PropertyType, QuotedPrice, AreaSqFt,
          Region, Taluk, Village, Pincode, SurveyNumber, Latitude, Longitude,
          RtcFlag, MutationFlag, FamilyTreeFlag, NonAgriESwathuFlag, HouseNumber,
          BorderTreesInfo, AgriculturalNotes
        )
        OUTPUT INSERTED.PropertyId, INSERTED.IsHighlighted, INSERTED.AreaSqFt, INSERTED.AreaGuntas, INSERTED.AreaAcres
        VALUES (
          @SellerId, @Title, @TitleKn, @PropertyType, @QuotedPrice, @AreaSqFt,
          @Region, @Taluk, @Village, @Pincode, @SurveyNumber, @Latitude, @Longitude,
          @RtcFlag, @MutationFlag, @FamilyTreeFlag, @NonAgriESwathuFlag, @HouseNumber,
          @BorderTreesInfo, @AgriculturalNotes
        );
      `);

    const created = insertRes.recordset[0];

    if (Array.isArray(photoUrls)) {
      for (let i = 0; i < photoUrls.length; i++) {
        await pool.request()
          .input('PropertyId', sql.Int, created.PropertyId)
          .input('FileUrl', sql.NVarChar(500), String(photoUrls[i]))
          .input('IsPrimary', sql.Bit, i === 0 ? 1 : 0)
          .query(`
            INSERT INTO dbo.PropertyMedia (PropertyId, MediaType, FileUrl, IsPrimary)
            VALUES (@PropertyId, N'Photo', @FileUrl, @IsPrimary);
          `);
      }
    }

    res.status(201).json({ property: created });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create property';
    res.status(500).json({ error: message });
  }
});

// POST /api/properties/:id/documents (Seller: Required Document Upload Flow)
router.post('/:id/documents', requireRole('Seller', 'Admin'), upload.single('document'), async (req: AuthRequest, res: Response) => {
  try {
    const propertyId = parseInt(req.params.id, 10);
    const { documentType } = req.body;
    const file = req.file;

    if (Number.isNaN(propertyId) || !documentType || !file) {
      res.status(400).json({ error: 'Valid propertyId, documentType, and uploaded file are required.' });
      return;
    }

    const pool = await getPool();
    const docRes = await pool.request()
      .input('PropertyId', sql.Int, propertyId)
      .input('DocumentType', sql.NVarChar(50), documentType)
      .input('FileName', sql.NVarChar(255), file.originalname)
      .input('FilePath', sql.NVarChar(500), `/uploads/${file.filename}`)
      .input('MimeType', sql.NVarChar(100), file.mimetype)
      .input('FileSizeBytes', sql.BigInt, file.size)
      .query(`
        INSERT INTO dbo.PropertyDocuments (PropertyId, DocumentType, FileName, FilePath, MimeType, FileSizeBytes, VerificationStatus)
        OUTPUT INSERTED.*
        VALUES (@PropertyId, @DocumentType, @FileName, @FilePath, @MimeType, @FileSizeBytes, N'Uploaded');
      `);

    res.status(201).json({ document: docRes.recordset[0] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Document upload failed';
    res.status(500).json({ error: message });
  }
});

export default router;
