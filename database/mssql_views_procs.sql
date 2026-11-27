-- ============================================================================
-- Bhoomi99 - Microsoft SQL Server Views & Stored Procedures
-- Analytics (Hourly/Daily/Weekly Clicks), Highlighted Properties,
-- Rating-Based Push Notifications, and Review Aggregation.
-- ============================================================================

USE Bhoomi99DB;
GO

-- ============================================================================
-- 1. VIEW: Property Listing Summary with Calculated Rates & Lord Reviews
-- ============================================================================
IF OBJECT_ID(N'dbo.vw_PropertyListingSummary', N'V') IS NOT NULL
    DROP VIEW dbo.vw_PropertyListingSummary;
GO

CREATE VIEW dbo.vw_PropertyListingSummary
AS
SELECT
    p.PropertyId,
    p.SellerId,
    u.FullName AS SellerName,
    u.PhoneNumber AS SellerPhone,
    u.RatingScore AS SellerRating,
    p.Title,
    p.TitleKn,
    p.PropertyType,
    p.QuotedPrice,
    p.AreaSqFt,
    p.AreaGuntas,
    p.AreaAcres,
    -- Server-side Rate Calculations (Safe against division by zero)
    CAST(p.QuotedPrice / NULLIF(p.AreaSqFt, 0) AS DECIMAL(18, 2)) AS PricePerSqFt,
    CAST(p.QuotedPrice / NULLIF(p.AreaGuntas, 0) AS DECIMAL(18, 2)) AS PricePerGunta,
    CAST(p.QuotedPrice / NULLIF(p.AreaAcres, 0) AS DECIMAL(18, 2)) AS PricePerAcre,
    p.Region,
    p.Taluk,
    p.Village,
    p.Pincode,
    p.SurveyNumber,
    p.Latitude,
    p.Longitude,
    p.RtcFlag,
    p.MutationFlag,
    p.FamilyTreeFlag,
    p.NonAgriESwathuFlag,
    p.HouseNumber,
    p.IsHighlighted,
    p.BorderTreesInfo,
    p.AgriculturalNotes,
    p.PropertyViews,
    p.PropertyRating,
    p.Status,
    p.CreatedAt,
    (SELECT TOP 1 FileUrl FROM dbo.PropertyMedia pm WHERE pm.PropertyId = p.PropertyId AND pm.MediaType = N'Photo' ORDER BY pm.IsPrimary DESC, pm.MediaId ASC) AS PrimaryPhotoUrl,
    (SELECT COUNT(1) FROM dbo.PropertyReviews pr WHERE pr.PropertyId = p.PropertyId AND pr.IsLordReview = 1) AS LordReviewCount,
    (SELECT COUNT(1) FROM dbo.PropertyDocuments pd WHERE pd.PropertyId = p.PropertyId) AS UploadedDocumentCount
FROM dbo.Properties p
INNER JOIN dbo.Users u ON u.UserId = p.SellerId;
GO

-- ============================================================================
-- 2. STORED PROCEDURE: Record Property Click & Increment View Counter
-- ============================================================================
IF OBJECT_ID(N'dbo.sp_RecordPropertyClick', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_RecordPropertyClick;
GO

CREATE PROCEDURE dbo.sp_RecordPropertyClick
    @PropertyId INT,
    @UserId INT = NULL,
    @SessionId NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRAN;
    BEGIN TRY
        INSERT INTO dbo.PropertyClicks (PropertyId, UserId, SessionId, ClickedAt)
        VALUES (@PropertyId, @UserId, @SessionId, SYSUTCDATETIME());

        UPDATE dbo.Properties
        SET PropertyViews = PropertyViews + 1,
            UpdatedAt = SYSUTCDATETIME()
        WHERE PropertyId = @PropertyId;

        COMMIT TRAN;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRAN;
        THROW;
    END CATCH
END;
GO

-- ============================================================================
-- 3. STORED PROCEDURE: Hourly, Daily & Weekly Property Click Analytics
-- ============================================================================
IF OBJECT_ID(N'dbo.sp_GetPropertyClickAnalytics', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_GetPropertyClickAnalytics;
GO

CREATE PROCEDURE dbo.sp_GetPropertyClickAnalytics
    @PropertyId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    -- Result Set 1: Clicks Per Hour (Last 24 Hours)
    SELECT
        FORMAT(DATEADD(HOUR, DATEDIFF(HOUR, 0, ClickedAt), 0), 'yyyy-MM-dd HH:00') AS HourBucket,
        COUNT(1) AS ClickCount
    FROM dbo.PropertyClicks
    WHERE ClickedAt >= DATEADD(HOUR, -24, SYSUTCDATETIME())
      AND (@PropertyId IS NULL OR PropertyId = @PropertyId)
    GROUP BY DATEADD(HOUR, DATEDIFF(HOUR, 0, ClickedAt), 0)
    ORDER BY HourBucket ASC;

    -- Result Set 2: Clicks Per Day (Last 30 Days)
    SELECT
        CAST(ClickedAt AS DATE) AS DayBucket,
        COUNT(1) AS ClickCount
    FROM dbo.PropertyClicks
    WHERE ClickedAt >= DATEADD(DAY, -30, SYSUTCDATETIME())
      AND (@PropertyId IS NULL OR PropertyId = @PropertyId)
    GROUP BY CAST(ClickedAt AS DATE)
    ORDER BY DayBucket ASC;

    -- Result Set 3: Clicks Per Week (Last 12 Weeks)
    SELECT
        DATEPART(YEAR, ClickedAt) AS YearNum,
        DATEPART(ISO_WEEK, ClickedAt) AS IsoWeekNum,
        CONCAT(DATEPART(YEAR, ClickedAt), '-W', RIGHT('0' + CAST(DATEPART(ISO_WEEK, ClickedAt) AS VARCHAR(2)), 2)) AS WeekBucket,
        COUNT(1) AS ClickCount
    FROM dbo.PropertyClicks
    WHERE ClickedAt >= DATEADD(WEEK, -12, SYSUTCDATETIME())
      AND (@PropertyId IS NULL OR PropertyId = @PropertyId)
    GROUP BY DATEPART(YEAR, ClickedAt), DATEPART(ISO_WEEK, ClickedAt)
    ORDER BY YearNum ASC, IsoWeekNum ASC;
END;
GO

-- ============================================================================
-- 4. STORED PROCEDURE: Add Property Review (with Lord Review '+' Support)
-- ============================================================================
IF OBJECT_ID(N'dbo.sp_AddPropertyReview', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_AddPropertyReview;
GO

CREATE PROCEDURE dbo.sp_AddPropertyReview
    @PropertyId INT,
    @ReviewerId INT,
    @Rating TINYINT,
    @ReviewText NVARCHAR(1000),
    @IsLordReview BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRAN;
    BEGIN TRY
        DECLARE @PlusMark NVARCHAR(5) = CASE WHEN @IsLordReview = 1 THEN N'+' ELSE NULL END;

        INSERT INTO dbo.PropertyReviews (PropertyId, ReviewerId, Rating, ReviewText, IsLordReview, PlusMark)
        VALUES (@PropertyId, @ReviewerId, @Rating, @ReviewText, @IsLordReview, @PlusMark);

        UPDATE p
        SET PropertyRating = ISNULL((
                SELECT CAST(AVG(CAST(Rating AS DECIMAL(4,2))) AS DECIMAL(3,2))
                FROM dbo.PropertyReviews
                WHERE PropertyId = @PropertyId
            ), 0.00),
            UpdatedAt = SYSUTCDATETIME()
        FROM dbo.Properties p
        WHERE p.PropertyId = @PropertyId;

        COMMIT TRAN;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRAN;
        THROW;
    END CATCH
END;
GO

-- ============================================================================
-- 5. STORED PROCEDURE: Rating-Based Push Notification Dispatch & Logging
-- ============================================================================
IF OBJECT_ID(N'dbo.sp_SendRatingBasedPushNotifications', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_SendRatingBasedPushNotifications;
GO

CREATE PROCEDURE dbo.sp_SendRatingBasedPushNotifications
    @SenderAdminId INT,
    @MinRating DECIMAL(3, 2) = 0.00,
    @MaxRating DECIMAL(3, 2) = 5.00,
    @TargetRole NVARCHAR(20) = NULL,        -- Optional: 'Buyer', 'Seller', or NULL for all non-admin
    @IndividualUserId INT = NULL,           -- Optional: target a specific user
    @Title NVARCHAR(200),
    @Body NVARCHAR(1000)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @FilterDesc NVARCHAR(100);
    IF @IndividualUserId IS NOT NULL
        SET @FilterDesc = CONCAT(N'Individual User #', @IndividualUserId);
    ELSE
        SET @FilterDesc = CONCAT(N'Rating ', @MinRating, N' - ', @MaxRating, ISNULL(N' (' + @TargetRole + N')', N' (All Roles)'));

    INSERT INTO dbo.PushNotifications (TargetUserId, SenderAdminId, RatingFilterUsed, Title, Body, DeliveryStatus)
    SELECT
        u.UserId,
        @SenderAdminId,
        @FilterDesc,
        @Title,
        @Body,
        CASE WHEN u.PushEndpoint IS NOT NULL OR u.PushToken IS NOT NULL THEN N'Delivered' ELSE N'Sent' END
    FROM dbo.Users u
    WHERE u.IsActive = 1
      AND u.Role <> N'Admin'
      AND (@IndividualUserId IS NULL OR u.UserId = @IndividualUserId)
      AND (@TargetRole IS NULL OR u.Role = @TargetRole)
      AND u.RatingScore >= @MinRating
      AND u.RatingScore <= @MaxRating;

    SELECT @@ROWCOUNT AS NotificationsDispatched, @FilterDesc AS RatingFilterUsed;
END;
GO
