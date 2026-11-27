# Bhoomi99 (ಭೂಮಿ99) — Scalable Real Estate & Cadastral Portal
### Built for Scale, Funding & Long-Term Growth (Inspired by 99acres & MagicBricks)

---

## 🌟 Executive Summary & Strategic Moat

Traditional portals like 99acres and MagicBricks are built primarily for urban apartments in Tier-1 cities (Bengaluru, Mumbai, Delhi). When applied to **coastal Karnataka and semi-urban revenue lands (Honnavar, Bhatkal, Udupi, Kumta, Karwar, Sirsi)**, they fail because buyers face legal ambiguity around:
1. **Revenue Survey & Hissa Numbers**
2. **Khata Type Discrepancies (Form 9 & 11A vs Form 11B vs RTC Pahani)**
3. **DC Conversion Status for agricultural plots**
4. **Language Barriers (English vs Kannada)**

**Bhoomi99** solves this with an institutional-grade land verification portal tailored for Karnataka, with a scalable architecture ready for VC funding and state-wide expansion.

---

## 🚀 Step-by-Step Roadmap & Modules Implemented

### Phase 1: MVP (Completed in Codebase)
* **OTP Multi-Role Login:** Support for **Owner**, **Agent**, **Builder**, and **Buyer** profiles.
* **Cadastral Post Property Wizard:** State (Karnataka), District (Uttara Kannada, Udupi, etc.), Taluk, Village, Pincode, Survey No, Hissa No, Site Size (with live conversion between Acres / Guntas / Sqft), Facing, Khata Type (11A, 11B, RTC, DC Converted, A-Khata), Photo uploads, and Video link.
* **Search & Filter Engine:** Filter by Place (Honnavar, Bhatkal, Udupi, Kumta, Karwar), Budget Slider, Sizing, Khata Type, and Facing.
* **Instant Lead Capture System:** When a buyer clicks "Contact" or "WhatsApp", an instant WhatsApp and SMS dispatch is triggered to the seller, and a ₹500 lead fee is tracked in the platform ledger.
* **Admin & Moderation Panel:** Review submitted listings, 1-click Approve/Reject, assign Verified RTC badges, inspect users, and audit platform revenue.

### Phase 2: Trust Features (What Makes Bhoomi99 Win)
* **Interactive Leaflet Cadastral Map:** Plots mapped with live geo-coordinates and clickable **Survey Boundary Polygons** (visualizing the actual ground survey sketch).
* **Physical Verified Tag:** Verification badge with field audit date, inspector notes, and 30-year Encumbrance Certificate (EC) audit record.
* **Bilingual English + Kannada Engine:** Instant one-click toggle across the entire application (`EN` ⮂ `ಕನ್ನಡ`).
* **E-Swathu Status Checker:** Digital Form 9 & 11A verification engine with 17-digit PID validation.
* **Integrated Land & Housing Loan EMI Calculator:** Sliders for loan amount, tenure (up to 30 years), and interest rates with monthly EMI breakdown.

### Phase 3: Monetization Engine (How You Earn)
* **Free Tier:** 1 listing free for 30 days.
* **Owner Boost Pack:** ₹999 for 5 listings / 90 days (Pinned to top, SMS alerts, Verified badge).
* **Agent Prime:** ₹2,999/month for 50 listings + direct buyer leads + agency microsite.
* **Builder Elite:** ₹9,999/month for 200 listings + homepage hero banner + dedicated account manager.
* **A La Carte Boosters:**
  * ₹199 for Top Ad Spotlight (7 days)
  * ₹499 for Video Listing Showcase
  * ₹1,499 for Physical RTC & Field Cadastral Inspection

---

## 📁 Modular Codebase Structure

```
c:\Users\karth\Downloads\estate\
│
├── index.html                   # Module 1: Homepage & Discovery Portal
├── search.html                  # Module 2: Search, Filters & Split Cadastral Map View
├── property-detail.html         # Module 3: Detailed Property Page, RTC Badges & EMI
├── post-property.html           # Module 4: 5-Step Post Property Wizard
├── trust-tools.html             # Module 5 & 6: E-Swathu Checker, Land Converter & Due Diligence
├── pricing.html                 # Module 7: Subscription Tiers & Checkout Simulation
├── admin.html                   # Module 8: Moderation Queue, Lead Ledger & Revenue Metrics
│
├── css/
│   └── styles.css               # Design System (Emerald Green + Royal Blue + Trust Gold)
│
├── js/
│   ├── app.js                   # State Store, Bilingual i18n, Toast System, Lead Dispatch
│   ├── search.js                # Multi-Facet Filter Engine & Cadastral Queries
│   ├── map.js                   # Leaflet Map Engine & Survey Boundary Polygons
│   ├── post-property.js         # Wizard Validation & Multi-Unit Land Converter
│   ├── calculator.js            # Loan EMI & Guntas/Acres/Sqft Math Engine
│   └── admin.js                 # Listing Moderation & Platform Commission Ledger
│
├── data/
│   ├── properties.json          # Seed Properties (Honnavar, Bhatkal, Udupi, Kumta, Karwar)
│   └── karnataka-locations.json # Districts, Taluks, and Khata Classification Matrix
│
├── database/
│   ├── schema.sql               # Production-Grade PostgreSQL / PostGIS Schema (Scalable)
│   └── db-architecture.md       # High-Concurrency System Topology (Redis, PostGIS, CDN)
│
├── serve.ps1                    # 1-Click Local HTTP Server (Port 8080)
└── README.md                    # Project Architecture & Investor Brief
```

---

## 💡 Answers to Your Quote & Strategy Questions

### 1. Website Only vs. Mobile App + API
* **Phase 1 (MVP):** Responsive Progressive Web App (PWA). Over 85% of Indian property seekers browse on mobile browsers (Chrome / Safari) directly from WhatsApp links. A responsive web app delivers the fastest time-to-market and lowest user acquisition cost (zero app store download friction).
* **Phase 2 & 3 (Post-Funding):** Native Flutter / React Native Android app for local Coastal Agents and Field Verification Inspectors.

### 2. Area Coverage: Only Uttara Kannada & Udupi vs. Full Karnataka?
* **Beachhead Strategy (Recommended):** Start with **Uttara Kannada (Honnavar, Bhatkal, Kumta, Karwar, Sirsi)** and **Udupi (Udupi, Kundapura, Malpe, Karkala)**.
  * *Why?* This region has huge demand for coastal plots, arecanut plantations, and beachside properties, but standard portals have near-zero penetration here. You can establish monopoly trust in 60 days.
* **Full Karnataka Scaling:** The database schema and location dropdowns are already built with normalized support for all 31 Karnataka districts (Shivamogga, Dakshina Kannada, Bengaluru, Mysuru, Belagavi, etc.).

---

## ⚡ How to Run & Test Locally

You can run the portal immediately without installing external packages:

### Option A: Direct Browser Launch
Simply double-click `index.html` or open `index.html` in Chrome / Microsoft Edge.

### Option B: Local Server with PowerShell
Open PowerShell in this directory and run:
```powershell
.\serve.ps1
```
Then visit: `http://localhost:8080`
