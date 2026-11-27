-- ============================================================================
-- Bhoomi99 - Microsoft SQL Server Sample Seed Data
-- Coastal & Karnataka Regions, Taluks, Villages, Pincodes
-- ============================================================================

USE Bhoomi99DB;
GO

-- 1. SEED USERS (Admin, Sellers, Buyers with varied RatingScore & Geography)
INSERT INTO dbo.Users (FullName, Email, PhoneNumber, PasswordHash, Role, RatingScore, Region, Taluk, Village, Pincode, PushToken)
VALUES
(N'Admin Coordinator', N'admin@bhoomi99.in', N'+918023456789', N'$2b$10$demoAdminHashPlaceholder', N'Admin', 5.00, N'Uttara Kannada', N'Honnavar', N'Kasarkod', N'581334', N'fcm-admin-01'),
(N'Ganesh Hegde', N'ganesh.hegde@example.com', N'+919845012345', N'$2b$10$demoSellerHash1', N'Seller', 4.85, N'Uttara Kannada', N'Honnavar', N'Kasarkod', N'581334', N'fcm-seller-ganesh'),
(N'Prashanth Shetty', N'prashanth.shetty@example.com', N'+919731234567', N'$2b$10$demoSellerHash2', N'Seller', 4.65, N'Udupi', N'Udupi', N'Malpe', N'576108', N'fcm-seller-prashanth'),
(N'Mohd. Ismail', N'ismail.coastal@example.com', N'+919448098765', N'$2b$10$demoSellerHash3', N'Seller', 4.10, N'Uttara Kannada', N'Bhatkal', N'Mavalli', N'581320', N'fcm-seller-ismail'),
(N'Manjunath Bhat', N'manjunath.bhat@example.com', N'+919980112233', N'Buyer', N'Buyer', 4.90, N'Uttara Kannada', N'Sirsi', N'Banavasi', N'581318', N'fcm-buyer-manjunath'),
(N'Kavitha Rao', N'kavitha.rao@example.com', N'+919449887766', N'$2b$10$demoBuyerHash2', N'Buyer', 4.30, N'Udupi', N'Kundapura', N'Trasi', N'576235', N'fcm-buyer-kavitha'),
(N'Suresh Nayak', N'suresh.nayak@example.com', N'+919844332211', N'$2b$10$demoBuyerHash3', N'Buyer', 3.40, N'Dakshina Kannada', N'Mangaluru', N'Surathkal', N'575014', N'fcm-buyer-suresh'),
(N'Raghavendra Pai', N'raghu.pai@example.com', N'+919448223344', N'$2b$10$demoBuyerHash4', N'Buyer', 2.75, N'Uttara Kannada', N'Kumta', N'Mirjan', N'581333', NULL);
GO

-- Fix Role typo in row 5 if any? Wait: PasswordHash was 'Buyer' above, let's ensure clean values:
UPDATE dbo.Users SET PasswordHash = N'$2b$10$demoBuyerHash1', Role = N'Buyer' WHERE PhoneNumber = N'+919980112233';
GO

-- 2. SEED PROPERTIES (Mix of Highlighted [all 5 legal docs] and Standard)
DECLARE @SellerGanesh INT = (SELECT UserId FROM dbo.Users WHERE PhoneNumber = N'+919845012345');
DECLARE @SellerPrashanth INT = (SELECT UserId FROM dbo.Users WHERE PhoneNumber = N'+919731234567');
DECLARE @SellerIsmail INT = (SELECT UserId FROM dbo.Users WHERE PhoneNumber = N'+919448098765');

INSERT INTO dbo.Properties (
    SellerId, Title, TitleKn, PropertyType, QuotedPrice, AreaSqFt,
    Region, Taluk, Village, Pincode, SurveyNumber, Latitude, Longitude,
    RtcFlag, MutationFlag, FamilyTreeFlag, NonAgriESwathuFlag, HouseNumber,
    BorderTreesInfo, AgriculturalNotes, PropertyViews, PropertyRating
)
VALUES
(
    @SellerGanesh,
    N'2.25 Acre Riverfront Arecanut Plantation & Farmhouse',
    N'2.25 ಎಕರೆ ನದಿ ತೀರದ ಅಡಿಕೆ ತೋಟ ಮತ್ತು ತೋಟದ ಮನೆ',
    N'Agricultural',
    6800000.00,
    98010.00, -- 2.25 Acres = 90 Guntas = 98,010 Sq. Ft.
    N'Uttara Kannada', N'Honnavar', N'Kasarkod', N'581334', N'142/2A',
    14.2812000, 74.4439000,
    1, 1, 1, 1, N'GP-412/B', -- All 5 present -> IsHighlighted = 1
    N'42 mature Coconut palms, 18 Teakwood trees along East boundary, 25 Silver Oak & Bamboo fence on North.',
    N'Red laterite fertile soil, perennial open well + Sharavathi tributary lift irrigation, 3-phase agricultural power, drip lines installed.',
    148, 4.90
),
(
    @SellerPrashanth,
    N'E-Swathu 11A Residential Villa Plot near Malpe Beach',
    N'ಮಾಲ್ಪೆ ಬೀಚ್ ಬಳಿ ಇ-ಸ್ವತ್ತು 11ಎ ವಸತಿ ನಿವೇಶನ',
    N'Residential Plot',
    3200000.00,
    2400.00, -- ~2.20 Guntas
    N'Udupi', N'Udupi', N'Malpe', N'576108', N'218/12',
    13.3562000, 74.7042000,
    1, 1, 1, 1, N'15-02-88/11A', -- All 5 present -> IsHighlighted = 1
    N'8 Mango grafts and 4 Jackfruit trees along West compound wall; clear stone boundary markers.',
    N'Levelled dry red earth suitable for immediate villa/homestay construction. 40ft asphalted panchayat road.',
    215, 4.80
),
(
    @SellerIsmail,
    N'0.50 Acre Commercial NH-66 Highway Touch Land',
    N'ಭಟ್ಕಳ ಎನ್‌ಎಚ್-66 ಹೆದ್ದಾರಿ ಮುಖಾಮುಖಿ ವಾಣಿಜ್ಯ ಜಮೀನು',
    N'Commercial',
    14500000.00,
    21780.00, -- 20 Guntas = 0.50 Acre
    N'Uttara Kannada', N'Bhatkal', N'Mavalli', N'581320', N'89/4B',
    13.9872000, 74.5539000,
    1, 1, 0, 1, NULL, -- Missing FamilyTree & HouseNumber -> IsHighlighted = 0
    N'12 Acacia trees on rear South boundary; 120ft clear NH-66 frontage.',
    N'DC Converted commercial parcel ideal for showroom, fuel station, or coastal logistics hub.',
    94, 4.40
),
(
    @SellerGanesh,
    N'5.50 Acre Cashew & Black Pepper Estate with Borewell',
    N'5.50 ಎಕರೆ ಗೋಡಂಬಿ ಮತ್ತು ಕಾಳುಮೆಣಸು ತೋಟ',
    N'Agricultural',
    9500000.00,
    239580.00, -- 5.5 Acres = 220 Guntas
    N'Uttara Kannada', N'Kumta', N'Mirjan', N'581333', N'304/7',
    14.4925000, 74.4218000,
    1, 1, 1, 0, NULL, -- Agricultural only, no NA/HouseNo -> IsHighlighted = 0
    N'310 yielding Cashew trees, 140 Pepper vines on Areca/Coconut standards, 35 Wild Jack (Hebbalasu) border trees.',
    N'Gentle slope with natural rainwater harvesting pond and 2 open wells.',
    67, 4.50
);
GO

-- 3. SEED PROPERTY MEDIA (Photos)
INSERT INTO dbo.PropertyMedia (PropertyId, MediaType, FileUrl, Caption, IsPrimary)
VALUES
(1, N'Photo', N'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&auto=format&fit=crop&q=80', N'Arecanut & Coconut Plantation View', 1),
(1, N'Photo', N'https://images.unsplash.com/photo-1628624747186-a941c476b7ef?w=800&auto=format&fit=crop&q=80', N'East Boundary Teak & River Access', 0),
(2, N'Photo', N'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800&auto=format&fit=crop&q=80', N'Malpe E-Swathu 11A Corner Plot', 1),
(3, N'Photo', N'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&auto=format&fit=crop&q=80', N'NH-66 Highway Frontage Parcel', 1),
(4, N'Photo', N'https://images.unsplash.com/photo-1592417817098-8f3d6910985b?w=800&auto=format&fit=crop&q=80', N'Mirjan Cashew & Pepper Estate', 1);
GO

-- 4. SEED REQUIRED SELLER DOCUMENTS
INSERT INTO dbo.PropertyDocuments (PropertyId, DocumentType, FileName, FilePath, MimeType, VerificationStatus)
VALUES
(1, N'RTC_PAHANI', N'rtc_142_2A_kasarkod.pdf', N'/uploads/docs/rtc_142_2A_kasarkod.pdf', N'application/pdf', N'Verified'),
(1, N'MUTATION_EXTRACT', N'mr_extract_142_2A.pdf', N'/uploads/docs/mr_extract_142_2A.pdf', N'application/pdf', N'Verified'),
(1, N'FAMILY_TREE', N'vamshavruksha_hegde.pdf', N'/uploads/docs/vamshavruksha_hegde.pdf', N'application/pdf', N'Verified'),
(1, N'ESWATHU_NA_ORDER', N'eswathu_form9_11a.pdf', N'/uploads/docs/eswathu_form9_11a.pdf', N'application/pdf', N'Verified'),
(1, N'HOUSE_TAX_RECEIPT', N'gp_tax_412B.pdf', N'/uploads/docs/gp_tax_412B.pdf', N'application/pdf', N'Verified'),
(2, N'RTC_PAHANI', N'rtc_218_12_malpe.pdf', N'/uploads/docs/rtc_218_12_malpe.pdf', N'application/pdf', N'Verified'),
(2, N'ESWATHU_NA_ORDER', N'eswathu_11a_malpe.pdf', N'/uploads/docs/eswathu_11a_malpe.pdf', N'application/pdf', N'Verified');
GO

-- 5. SEED REVIEWS (Including Lord Review with '+' Plus Mark)
DECLARE @BuyerManjunath INT = (SELECT UserId FROM dbo.Users WHERE PhoneNumber = N'+919980112233');
DECLARE @BuyerKavitha INT = (SELECT UserId FROM dbo.Users WHERE PhoneNumber = N'+919449887766');

INSERT INTO dbo.PropertyReviews (PropertyId, ReviewerId, Rating, ReviewText, IsLordReview, PlusMark)
VALUES
(1, @BuyerManjunath, 5, N'Verified RTC, Mutation, and Family Tree on-site. Perennial water and 18 teak border trees add huge long-term value.', 1, N'+'),
(2, @BuyerKavitha, 5, N'Clean E-Swathu 11A Form 9/11 with House Number ready for immediate bank loan.', 1, N'+'),
(3, @BuyerManjunath, 4, N'Prime NH-66 visibility, DC conversion verified.', 0, NULL);
GO

-- 6. SEED PROPERTY CLICKS (Distributed across Hours, Days, and Weeks)
INSERT INTO dbo.PropertyClicks (PropertyId, UserId, SessionId, ClickedAt)
VALUES
(1, @BuyerManjunath, N'sess-001', DATEADD(MINUTE, -20, SYSUTCDATETIME())),
(1, @BuyerKavitha, N'sess-002', DATEADD(HOUR, -1, SYSUTCDATETIME())),
(1, NULL, N'guest-003', DATEADD(HOUR, -3, SYSUTCDATETIME())),
(2, @BuyerKavitha, N'sess-004', DATEADD(HOUR, -2, SYSUTCDATETIME())),
(2, NULL, N'guest-005', DATEADD(HOUR, -5, SYSUTCDATETIME())),
(3, @BuyerManjunath, N'sess-006', DATEADD(DAY, -1, SYSUTCDATETIME())),
(1, NULL, N'guest-007', DATEADD(DAY, -2, SYSUTCDATETIME())),
(2, NULL, N'guest-008', DATEADD(DAY, -3, SYSUTCDATETIME())),
(4, @BuyerManjunath, N'sess-009', DATEADD(DAY, -5, SYSUTCDATETIME())),
(1, NULL, N'guest-010', DATEADD(DAY, -9, SYSUTCDATETIME())),
(3, NULL, N'guest-011', DATEADD(DAY, -14, SYSUTCDATETIME()));
GO

-- 7. SEED PUSH NOTIFICATION LOGS
DECLARE @AdminId INT = (SELECT UserId FROM dbo.Users WHERE Role = N'Admin');
EXEC dbo.sp_SendRatingBasedPushNotifications
    @SenderAdminId = @AdminId,
    @MinRating = 4.50,
    @MaxRating = 5.00,
    @TargetRole = N'Buyer',
    @IndividualUserId = NULL,
    @Title = N'New Highlighted RTC + E-Swathu Land in Honnavar',
    @Body = N'2.25 Acre riverfront Arecanut farm with verified RTC, Mutation, Family Tree & House No is now live.';
GO
