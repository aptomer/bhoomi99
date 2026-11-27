-- ============================================================================
-- Bhoomi99 (ಭೂಮಿ99) - Enterprise Scalable Real Estate Portal Database Schema
-- Designed for PostgreSQL 15+ / PostGIS (Compatible with MySQL 8 / Aurora)
-- High Concurrency, Partition-Ready, Cadastral & Khata Compliant
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- ----------------------------------------------------------------------------
-- 1. USERS & AUTHENTICATION (Multi-Role: Owner, Agent, Builder, Buyer, Admin)
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'agent', 'builder', 'buyer', 'admin')),
    company_name VARCHAR(200),
    rera_number VARCHAR(80),
    is_phone_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    is_kyc_verified BOOLEAN DEFAULT FALSE,
    preferred_language VARCHAR(5) DEFAULT 'en' CHECK (preferred_language IN ('en', 'kn')),
    wallet_balance NUMERIC(12, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_phone ON users(phone_number);
CREATE INDEX idx_users_role ON users(role);

-- OTP & Session Management
CREATE TABLE user_otp_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(15) NOT NULL,
    otp_code VARCHAR(6) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    ip_address VARCHAR(45),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_otp_phone_time ON user_otp_sessions(phone_number, expires_at);

-- ----------------------------------------------------------------------------
-- 2. KARNATAKA ADMINISTRATIVE GEOGRAPHY (District, Taluk, Hobli, Village)
-- ----------------------------------------------------------------------------
CREATE TABLE karnataka_districts (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    name_kn VARCHAR(100) NOT NULL,
    state_code VARCHAR(10) DEFAULT 'KA'
);

CREATE TABLE karnataka_taluks (
    id SERIAL PRIMARY KEY,
    district_id INT REFERENCES karnataka_districts(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    name_kn VARCHAR(100) NOT NULL
);

CREATE TABLE karnataka_villages (
    id SERIAL PRIMARY KEY,
    taluk_id INT REFERENCES karnataka_taluks(id) ON DELETE CASCADE,
    village_name VARCHAR(120) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    e_swathu_gram_panchayat VARCHAR(120)
);

CREATE INDEX idx_villages_taluk ON karnataka_villages(taluk_id);

-- ----------------------------------------------------------------------------
-- 3. PROPERTIES (Cadastral, Khata, Survey Details, PostGIS Boundaries)
-- ----------------------------------------------------------------------------
CREATE TABLE properties (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title VARCHAR(255) NOT NULL,
    title_kn VARCHAR(255),
    description TEXT,
    property_category VARCHAR(50) NOT NULL CHECK (
        property_category IN ('agricultural', 'residential_plot', 'commercial', 'beachside', 'villa_house')
    ),
    
    -- Geographic & Administrative Cadastre
    state VARCHAR(50) DEFAULT 'Karnataka',
    district VARCHAR(80) NOT NULL,
    taluk VARCHAR(80) NOT NULL,
    place VARCHAR(100) NOT NULL,
    village VARCHAR(120),
    pincode VARCHAR(10) NOT NULL,
    
    -- Cadastral Revenue Information (Crucial for Karnataka Land Trust)
    survey_number VARCHAR(50) NOT NULL,
    hissa_number VARCHAR(30),
    khata_type VARCHAR(40) NOT NULL CHECK (
        khata_type IN ('RTC', '11A', '11B', 'A_KHATA', 'B_KHATA', 'DC_CONVERTED')
    ),
    e_swathu_pid VARCHAR(80),
    e_swathu_verified BOOLEAN DEFAULT FALSE,
    
    -- Land Sizing & Conversions
    area_acres NUMERIC(10, 4) DEFAULT 0,
    area_guntas NUMERIC(10, 2) DEFAULT 0,
    area_cents NUMERIC(10, 2) DEFAULT 0,
    area_sqft NUMERIC(12, 2) NOT NULL,
    facing VARCHAR(20) CHECK (facing IN ('East', 'North', 'North-East', 'West', 'South', 'South-East', 'North-West', 'South-West')),
    road_width_feet INT,
    
    -- Valuation & Financials
    total_amount NUMERIC(14, 2) NOT NULL,
    price_per_sqft NUMERIC(10, 2),
    is_negotiable BOOLEAN DEFAULT TRUE,
    guidance_value_estimate NUMERIC(14, 2),
    
    -- Geolocation & Survey Polygon Boundary (Phase 2 Map Feature)
    latitude NUMERIC(10, 7),
    longitude NUMERIC(10, 7),
    survey_boundary_polygon GEOMETRY(Polygon, 4326),
    
    -- Trust & Verification Pipeline
    is_verified BOOLEAN DEFAULT FALSE,
    verified_by_staff_id UUID REFERENCES users(id),
    verified_badge_type VARCHAR(80),
    verification_notes TEXT,
    verified_at TIMESTAMP WITH TIME ZONE,
    
    -- Moderation & Publishing Status
    listing_status VARCHAR(20) DEFAULT 'pending' CHECK (listing_status IN ('pending', 'approved', 'rejected', 'expired', 'sold')),
    is_featured BOOLEAN DEFAULT FALSE,
    is_top_ad BOOLEAN DEFAULT FALSE,
    has_video_listing BOOLEAN DEFAULT FALSE,
    views_count INT DEFAULT 0,
    inquiry_count INT DEFAULT 0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_props_district_taluk ON properties(district, taluk);
CREATE INDEX idx_props_price ON properties(total_amount);
CREATE INDEX idx_props_khata ON properties(khata_type);
CREATE INDEX idx_props_survey ON properties(survey_number);
CREATE INDEX idx_props_status ON properties(listing_status, is_verified);

-- ----------------------------------------------------------------------------
-- 4. PROPERTY MEDIA & LEGAL DOCUMENTS
-- ----------------------------------------------------------------------------
CREATE TABLE property_media (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    media_type VARCHAR(20) CHECK (media_type IN ('image', 'video', 'rtc_doc', 'survey_sketch', 'ec_certificate')),
    media_url TEXT NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    display_order INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_media_property ON property_media(property_id);

-- ----------------------------------------------------------------------------
-- 5. LEADS & COMMISSION SYSTEM (SMS + WhatsApp Alerts + Monetization)
-- ----------------------------------------------------------------------------
CREATE TABLE leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    buyer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    buyer_name VARCHAR(150) NOT NULL,
    buyer_phone VARCHAR(15) NOT NULL,
    buyer_email VARCHAR(150),
    buyer_budget NUMERIC(14, 2),
    message TEXT,
    
    -- Instant Notification Telemetry
    sms_dispatched BOOLEAN DEFAULT FALSE,
    sms_gateway_response TEXT,
    whatsapp_dispatched BOOLEAN DEFAULT FALSE,
    whatsapp_message_id VARCHAR(100),
    
    -- Lead Monetization & Commission Model
    lead_type VARCHAR(30) DEFAULT 'direct_inquiry' CHECK (lead_type IN ('direct_inquiry', 'site_visit_request', 'verified_callback')),
    is_commission_applicable BOOLEAN DEFAULT TRUE,
    commission_amount NUMERIC(10, 2) DEFAULT 0.00,
    commission_status VARCHAR(20) DEFAULT 'unbilled' CHECK (commission_status IN ('unbilled', 'invoiced', 'collected', 'waived')),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_leads_seller ON leads(seller_id);
CREATE INDEX idx_leads_prop ON leads(property_id);
CREATE INDEX idx_leads_commission ON leads(commission_status);

-- ----------------------------------------------------------------------------
-- 6. MONETIZATION, SUBSCRIPTION TIERS & ADD-ONS (Phase 3 Engine)
-- ----------------------------------------------------------------------------
CREATE TABLE subscription_plans (
    id SERIAL PRIMARY KEY,
    plan_code VARCHAR(40) UNIQUE NOT NULL,
    plan_name VARCHAR(100) NOT NULL,
    target_role VARCHAR(20) NOT NULL CHECK (target_role IN ('owner', 'agent', 'builder')),
    price_inr NUMERIC(10, 2) NOT NULL,
    duration_days INT NOT NULL,
    listing_quota INT NOT NULL,
    featured_quota INT DEFAULT 0,
    verified_leads_included INT DEFAULT 0,
    homepage_banner_included BOOLEAN DEFAULT FALSE,
    features JSONB NOT NULL
);

-- Seed Defined Plans
INSERT INTO subscription_plans (plan_code, plan_name, target_role, price_inr, duration_days, listing_quota, featured_quota, verified_leads_included, homepage_banner_included, features) VALUES
('FREE_TIER', 'Free Starter Listing', 'owner', 0.00, 30, 1, 0, 1, FALSE, '{"support": "standard", "badge": false}'),
('OWNER_PRO_999', 'Owner Boost Pack', 'owner', 999.00, 90, 5, 2, 10, FALSE, '{"featured_top": true, "sms_alerts": true, "validity_days": 90}'),
('AGENT_PRIME_2999', 'Agent Prime Monthly', 'agent', 2999.00, 30, 50, 15, 100, FALSE, '{"lead_dashboard": true, "verified_agent_badge": true, "whatsapp_crm": true}'),
('BUILDER_ELITE_9999', 'Builder Enterprise', 'builder', 9999.00, 30, 200, 50, 500, TRUE, '{"homepage_banner": true, "dedicated_rm": true, "microsite": true}');

CREATE TABLE user_subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id INT NOT NULL REFERENCES subscription_plans(id),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'exhausted', 'cancelled')),
    start_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    remaining_listings INT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payment_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    order_type VARCHAR(40) CHECK (order_type IN ('subscription', 'top_ad_199', 'video_listing_499', 'rtc_verification_1499', 'lead_commission')),
    amount NUMERIC(10, 2) NOT NULL,
    currency VARCHAR(5) DEFAULT 'INR',
    gateway VARCHAR(30) DEFAULT 'RAZORPAY',
    gateway_order_id VARCHAR(100),
    gateway_payment_id VARCHAR(100),
    payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'successful', 'failed', 'refunded')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pay_user ON payment_transactions(user_id);
CREATE INDEX idx_pay_status ON payment_transactions(payment_status);

-- ----------------------------------------------------------------------------
-- 7. E-SWATHU & GOVERNMENT RECORD VERIFICATION AUDIT TRAIL
-- ----------------------------------------------------------------------------
CREATE TABLE e_swathu_checks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    property_id UUID REFERENCES properties(id),
    input_gram_panchayat VARCHAR(120),
    input_property_id VARCHAR(80),
    form_type VARCHAR(20) CHECK (form_type IN ('FORM_9', 'FORM_11A', 'FORM_11B', 'RTC')),
    verification_status VARCHAR(40) NOT NULL,
    api_response_raw JSONB,
    checked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_eswathu_audit ON e_swathu_checks(input_property_id);
