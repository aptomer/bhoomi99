# Bhoomi99 - Scalable Database & Infrastructure Architecture (99acres / MagicBricks Class)

This document details the high-concurrency, scalable backend and database topology designed to support millions of property searches, instant WhatsApp/SMS lead dispatches, and Karnataka revenue record validations.

---

## 1. System Architecture Overview

```
                      [ User Web / Mobile Client ]
                                    |
                            [ Cloudflare CDN ]
                         (SSL / DDoS / Image Cache)
                                    |
                    [ AWS ALB / NGINX Load Balancer ]
                                    |
         +--------------------------+--------------------------+
         |                                                     |
[ API Gateway / Node.js / Go ]                     [ Background Workers ]
  - REST & GraphQL Endpoints                         - SMS & WhatsApp Dispatch
  - Full-Text & Cadastral Queries                    - E-Swathu Web Scraping/API
  - Razorpay / Cashfree Webhooks                     - Image/Video Processing (FFmpeg)
         |                                                     |
         +--------------------------+--------------------------+
                                    |
       +----------------------------+----------------------------+
       |                                                         |
[ Redis Cluster ]                                     [ Primary PostgreSQL + PostGIS ]
  - OTP Sessions & Token Store                          - ACID Relational Data
  - Hot Listing Cache                                   - Survey Boundary Polygons
  - Real-time Lead Counters                             - Read Replicas (x3 for Search)
       |                                                         |
[ Elasticsearch / Typesense ]                         [ AWS S3 / Cloudflare R2 ]
  - Sub-millisecond Typo-tolerant Search               - High-res Land Photos
  - Honnavar, Bhatkal, Udupi Auto-suggest               - Drone 4K Videos & Scanned RTCs
```

---

## 2. Scalability Decisions for 10x Growth

### A. Geolocation & Cadastral Indexing (PostGIS)
* Every property listing stores standard `(latitude, longitude)` as well as a PostGIS `GEOMETRY(Polygon, 4326)` for actual survey plot boundaries.
* Spatial indexing: `CREATE INDEX idx_props_geom ON properties USING GIST(survey_boundary_polygon);`
* Allows buyers to click any polygon on the map and instantly retrieve cadastral metadata (Survey No, Hissa, Khata).

### B. High Read-to-Write Ratio (Read Replicas & Redis)
* In real estate portals like 99acres, reads outnumber writes 500:1.
* Property detail pages and search results are cached in Redis with a 15-minute TTL.
* Cache invalidation is triggered on property edits or status approvals.

### C. Lead Dispatch Queue (Zero Loss & Retries)
* When a buyer clicks **"Contact Seller"**, the request is immediately enqueued into a Redis BullMQ / RabbitMQ queue.
* The seller receives an SMS and an actionable WhatsApp message with a 1-tap link to connect.
* The lead commission record is guaranteed via database transaction isolation level `READ COMMITTED`.

---

## 3. Karnataka Land Compliance Module

| Document | State Entity | Verification Logic |
| :--- | :--- | :--- |
| **RTC (Pahani / Form 16)** | Bhoomi Revenue Dept | Matches Survey No, Hissa, Owner Name, Extent in Acres/Guntas, Mutation Register (MR) status. |
| **E-Swathu Form 9 & 11A** | Rural Development & Panchayati Raj | 17-digit PID validation. Confirms land within Grama Thana or legally approved layout. |
| **Form 11B** | Gram Panchayat | Identifies unapproved / regularized layouts subject to local tax. |
| **DC Conversion Order** | Deputy Commissioner | Conversion from Agricultural to Non-Agricultural (Residential/Commercial). |
