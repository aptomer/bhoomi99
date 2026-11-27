-- ============================================================================
-- Bhoomi99 - Karnataka Land & Agricultural Real Estate Marketplace
-- Primary Database: Microsoft SQL Server (T-SQL 2019 / 2022+)
-- Supports: RTC/Pahani, Mutation, Family Tree, E-Swathu/NA, House Number,
--           GPS Pin, Border Trees, Sq.Ft/Gunta/Acre, Click Analytics,
--           Lord Review (+), and Rating-Based Push Notifications.
-- ============================================================================

IF DB_ID(N'Bhoomi99DB') IS NULL
BEGIN
    CREATE DATABASE Bhoomi99DB;
END
GO

USE Bhoomi99DB;
GO

-- ============================================================================
-- 1. USERS TABLE (Guest, Buyer, Seller, Admin + Geography + Rating + Web Push)
-- ============================================================================
IF OBJECT_ID(N'dbo.Users', N'U') IS NOT NULL DROP TABLE dbo.PushNotifications;
IF OBJECT_ID(N'dbo.PropertyClicks', N'U') IS NOT NULL DROP TABLE dbo.PropertyClicks;
IF OBJECT_ID(N'dbo.PropertyReviews', N'U') IS NOT NULL DROP TABLE dbo.PropertyReviews;
IF OBJECT_ID(N'dbo.PropertyDocuments', N'U') IS NOT NULL DROP TABLE dbo.PropertyDocuments;
IF OBJECT_ID(N'dbo.PropertyMedia', N'U') IS NOT NULL DROP TABLE dbo.PropertyMedia;
IF OBJECT_ID(N'dbo.Properties', N'U') IS NOT NULL DROP TABLE dbo.Properties;
IF OBJECT_ID(N'dbo.Users', N'U') IS NOT NULL DROP TABLE dbo.Users;
GO

CREATE TABLE dbo.Users (
    UserId              INT IDENTITY(1,1) PRIMARY KEY,
    FullName            NVARCHAR(150) NOT NULL,
    Email               NVARCHAR(150) NULL,
    PhoneNumber         NVARCHAR(20) NOT NULL UNIQUE,
    PasswordHash        NVARCHAR(255) NOT NULL,
    Role                NVARCHAR(20) NOT NULL
                        CONSTRAINT CK_Users_Role CHECK (Role IN (N'Guest', N'Buyer', N'Seller', N'Admin')),
    RatingScore         DECIMAL(3, 2) NOT NULL DEFAULT 4.00
                        CONSTRAINT CK_Users_Rating CHECK (RatingScore >= 0.00 AND RatingScore <= 5.00),
    Region              NVARCHAR(100) NOT NULL,   -- e.g., Coastal Karnataka / Uttara Kannada
    Taluk               NVARCHAR(100) NOT NULL,   -- e.g., Honnavar, Bhatkal, Udupi
    Village             NVARCHAR(120) NOT NULL,   -- e.g., Kasarkod, Mavalli, Malpe
    Pincode             NVARCHAR(10) NOT NULL,
    PushEndpoint        NVARCHAR(500) NULL,       -- Web Push subscription endpoint
    PushP256dh          NVARCHAR(255) NULL,       -- Web Push public key
    PushAuth            NVARCHAR(255) NULL,       -- Web Push auth secret
    PushToken           NVARCHAR(255) NULL,       -- Optional FCM / Device token
    IsActive            BIT NOT NULL DEFAULT 1,
    CreatedAt           DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt           DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

CREATE NONCLUSTERED INDEX IX_Users_Role_Rating ON dbo.Users (Role, RatingScore DESC);
CREATE NONCLUSTERED INDEX IX_Users_Geo ON dbo.Users (Region, Taluk, Village, Pincode);
GO

-- ============================================================================
-- 2. PROPERTIES TABLE (Cadastral, Legal Flags, GPS Pin, Border Trees, Area)
-- Standard Karnataka Conversions:
--   1 Gunta = 1,089 Sq. Ft.
--   1 Acre  = 40 Guntas = 43,560 Sq. Ft.
-- ============================================================================
CREATE TABLE dbo.Properties (
    PropertyId          INT IDENTITY(1,1) PRIMARY KEY,
    SellerId            INT NOT NULL
                        CONSTRAINT FK_Properties_Seller FOREIGN KEY REFERENCES dbo.Users(UserId),
    Title               NVARCHAR(250) NOT NULL,
    TitleKn             NVARCHAR(250) NULL,
    PropertyType        NVARCHAR(50) NOT NULL DEFAULT N'Agricultural'
                        CONSTRAINT CK_Properties_Type CHECK (PropertyType IN (N'Agricultural', N'Residential Plot', N'Commercial', N'House/Villa')),
    QuotedPrice         DECIMAL(18, 2) NOT NULL
                        CONSTRAINT CK_Properties_Price CHECK (QuotedPrice > 0),
    AreaSqFt            DECIMAL(18, 2) NOT NULL
                        CONSTRAINT CK_Properties_Area CHECK (AreaSqFt > 0),

    -- Computed Columns for Gunta & Acre & Unit Rates
    AreaGuntas          AS (CAST(AreaSqFt / 1089.0 AS DECIMAL(18, 4))) PERSISTED,
    AreaAcres           AS (CAST(AreaSqFt / 43560.0 AS DECIMAL(18, 4))) PERSISTED,

    -- Geographic Metadata
    Region              NVARCHAR(100) NOT NULL,
    Taluk               NVARCHAR(100) NOT NULL,
    Village             NVARCHAR(120) NOT NULL,
    Pincode             NVARCHAR(10) NOT NULL,
    SurveyNumber        NVARCHAR(60) NULL,

    -- GPS Pin Coordinates
    Latitude            DECIMAL(10, 7) NOT NULL,
    Longitude           DECIMAL(10, 7) NOT NULL,

    -- Legal & Cadastral Verification Flags
    RtcFlag             BIT NOT NULL DEFAULT 0,          -- RTC / Pahani available
    MutationFlag        BIT NOT NULL DEFAULT 0,          -- Mutation Register (MR) available
    FamilyTreeFlag      BIT NOT NULL DEFAULT 0,          -- Family Tree (Vamshavruksha) available
    NonAgriESwathuFlag  BIT NOT NULL DEFAULT 0,          -- NA Conversion / E-Swathu 9/11A
    HouseNumber         NVARCHAR(60) NULL,               -- Gram Panchayat / Municipal House No

    -- Highlighted Property: Automatically 1 when all 5 legal/cadastral attributes exist
    IsHighlighted       AS (
                            CASE
                                WHEN RtcFlag = 1
                                 AND MutationFlag = 1
                                 AND FamilyTreeFlag = 1
                                 AND NonAgriESwathuFlag = 1
                                 AND NULLIF(LTRIM(RTRIM(HouseNumber)), N'') IS NOT NULL
                                THEN CAST(1 AS BIT)
                                ELSE CAST(0 AS BIT)
                            END
                        ) PERSISTED,

    -- Agricultural & Border Trees Info
    BorderTreesInfo     NVARCHAR(500) NULL,
    AgriculturalNotes   NVARCHAR(MAX) NULL,

    -- Engagement & Rating Aggregates
    PropertyViews       INT NOT NULL DEFAULT 0,
    PropertyRating      DECIMAL(3, 2) NOT NULL DEFAULT 0.00,
    Status              NVARCHAR(20) NOT NULL DEFAULT N'Active'
                        CONSTRAINT CK_Properties_Status CHECK (Status IN (N'Active', N'Pending', N'Sold', N'Archived')),
    CreatedAt           DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt           DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

CREATE NONCLUSTERED INDEX IX_Properties_Geo ON dbo.Properties (Region, Taluk, Village, Pincode);
CREATE NONCLUSTERED INDEX IX_Properties_Highlighted ON dbo.Properties (IsHighlighted DESC, PropertyRating DESC, CreatedAt DESC);
CREATE NONCLUSTERED INDEX IX_Properties_Seller ON dbo.Properties (SellerId);
GO

-- ============================================================================
-- 3. PROPERTY MEDIA (Land Photos)
-- ============================================================================
CREATE TABLE dbo.PropertyMedia (
    MediaId             INT IDENTITY(1,1) PRIMARY KEY,
    PropertyId          INT NOT NULL
                        CONSTRAINT FK_PropertyMedia_Property FOREIGN KEY REFERENCES dbo.Properties(PropertyId) ON DELETE CASCADE,
    MediaType           NVARCHAR(20) NOT NULL DEFAULT N'Photo'
                        CONSTRAINT CK_PropertyMedia_Type CHECK (MediaType IN (N'Photo', N'Video')),
    FileUrl             NVARCHAR(500) NOT NULL,
    Caption             NVARCHAR(200) NULL,
    IsPrimary           BIT NOT NULL DEFAULT 0,
    UploadedAt          DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

CREATE NONCLUSTERED INDEX IX_PropertyMedia_Property ON dbo.PropertyMedia (PropertyId, IsPrimary DESC);
GO

-- ============================================================================
-- 4. PROPERTY DOCUMENTS (Mandatory/Structured Seller Uploads)
-- ============================================================================
CREATE TABLE dbo.PropertyDocuments (
    DocumentId          INT IDENTITY(1,1) PRIMARY KEY,
    PropertyId          INT NOT NULL
                        CONSTRAINT FK_PropertyDocuments_Property FOREIGN KEY REFERENCES dbo.Properties(PropertyId) ON DELETE CASCADE,
    DocumentType        NVARCHAR(50) NOT NULL
                        CONSTRAINT CK_PropertyDocs_Type CHECK (DocumentType IN (N'RTC_PAHANI', N'MUTATION_EXTRACT', N'FAMILY_TREE', N'ESWATHU_NA_ORDER', N'HOUSE_TAX_RECEIPT')),
    FileName            NVARCHAR(255) NOT NULL,
    FilePath            NVARCHAR(500) NOT NULL,
    MimeType            NVARCHAR(100) NULL,
    FileSizeBytes       BIGINT NULL,
    VerificationStatus  NVARCHAR(30) NOT NULL DEFAULT N'Uploaded'
                        CONSTRAINT CK_PropertyDocs_Status CHECK (VerificationStatus IN (N'Pending', N'Uploaded', N'Verified', N'Rejected')),
    UploadedAt          DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

CREATE NONCLUSTERED INDEX IX_PropertyDocuments_Prop ON dbo.PropertyDocuments (PropertyId, DocumentType);
GO

-- ============================================================================
-- 5. PROPERTY REVIEWS (Includes Lord Review + Plus Highlight)
-- ============================================================================
CREATE TABLE dbo.PropertyReviews (
    ReviewId            INT IDENTITY(1,1) PRIMARY KEY,
    PropertyId          INT NOT NULL
                        CONSTRAINT FK_PropertyReviews_Property FOREIGN KEY REFERENCES dbo.Properties(PropertyId) ON DELETE CASCADE,
    ReviewerId          INT NOT NULL
                        CONSTRAINT FK_PropertyReviews_User FOREIGN KEY REFERENCES dbo.Users(UserId),
    Rating              TINYINT NOT NULL
                        CONSTRAINT CK_PropertyReviews_Rating CHECK (Rating >= 1 AND Rating <= 5),
    ReviewText          NVARCHAR(1000) NULL,
    IsLordReview        BIT NOT NULL DEFAULT 0,
    PlusMark            NVARCHAR(5) NULL, -- '+' when Lord Review / trusted highlight is marked
    CreatedAt           DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

CREATE NONCLUSTERED INDEX IX_PropertyReviews_Prop ON dbo.PropertyReviews (PropertyId, IsLordReview DESC, CreatedAt DESC);
GO

-- ============================================================================
-- 6. PROPERTY CLICKS (Timestamped for Hourly, Daily, and Weekly Analytics)
-- ============================================================================
CREATE TABLE dbo.PropertyClicks (
    ClickId             BIGINT IDENTITY(1,1) PRIMARY KEY,
    PropertyId          INT NOT NULL
                        CONSTRAINT FK_PropertyClicks_Property FOREIGN KEY REFERENCES dbo.Properties(PropertyId) ON DELETE CASCADE,
    UserId              INT NULL
                        CONSTRAINT FK_PropertyClicks_User FOREIGN KEY REFERENCES dbo.Users(UserId),
    SessionId           NVARCHAR(100) NULL,
    ClickedAt           DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

CREATE NONCLUSTERED INDEX IX_PropertyClicks_Time ON dbo.PropertyClicks (ClickedAt DESC, PropertyId);
CREATE NONCLUSTERED INDEX IX_PropertyClicks_Property ON dbo.PropertyClicks (PropertyId, ClickedAt DESC);
GO

-- ============================================================================
-- 7. PUSH NOTIFICATIONS (Rating-Filtered Dispatch & Delivery Logs)
-- ============================================================================
CREATE TABLE dbo.PushNotifications (
    NotificationId      BIGINT IDENTITY(1,1) PRIMARY KEY,
    TargetUserId        INT NOT NULL
                        CONSTRAINT FK_Push_TargetUser FOREIGN KEY REFERENCES dbo.Users(UserId),
    SenderAdminId       INT NOT NULL
                        CONSTRAINT FK_Push_Admin FOREIGN KEY REFERENCES dbo.Users(UserId),
    RatingFilterUsed    NVARCHAR(100) NOT NULL,   -- e.g., 'MinRating >= 4.5', 'Rating = 3.5..4.5', 'Individual'
    Title               NVARCHAR(200) NOT NULL,
    Body                NVARCHAR(1000) NOT NULL,
    SentAt              DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    DeliveryStatus      NVARCHAR(30) NOT NULL DEFAULT N'Sent'
                        CONSTRAINT CK_Push_Status CHECK (DeliveryStatus IN (N'Queued', N'Sent', N'Delivered', N'Failed'))
);
GO

CREATE NONCLUSTERED INDEX IX_PushNotifications_Sent ON dbo.PushNotifications (SentAt DESC, TargetUserId);
GO
