---
description: Complete system demo workflow for presentations
---

# Smart Inventory Management System - Presentation Workflow

This workflow prepares and demonstrates all features of the SIOML system for presentations or demos.

## Pre-Presentation Setup (15 minutes before)

### 1. Clean System Reset
Close all running services and reset the database.

```powershell
# Close all windows first, then:
Remove-Item sql_app.db -Force -ErrorAction SilentlyContinue
```

### 2. Activate Environment
```powershell
.\venv\Scripts\Activate.ps1
```

### 3. Create Fresh Database
// turbo
```powershell
python -m backend.update_db
```

### 4. Load Demo Data
```powershell
python -c "import sys; sys.path.insert(0, '.'); exec(open('backend/seed_data.py').read())"
```

This creates:
- 5 sample products (Laptop, Phone, Mouse, Keyboard, Monitor)
- 4 storage locations
- Initial inventory
- Sample inbound shipments

### 5. Start All Services
// turbo
```powershell
.\start_all.bat
```

**Wait for services to start (30 seconds):**
- Backend: http://localhost:8000 ✅
- Frontend: http://localhost:5173 ✅

### 6. Open Frontend in Browser
```powershell
start http://localhost:5173
```

## Presentation Flow (Demo Order)

### Part 1: Dashboard Overview (2 min)
**Navigate to:** Dashboard (Home icon)

**Highlight:**
- 📊 Real-time inventory metrics
- 📈 Stock level KPIs
- ⚠️ Low stock alerts
- 🔄 Recent activity feed

**Talking Points:**
> "This is the central command center showing inventory health at a glance. Notice the real-time metrics and low stock warnings."

---

### Part 2: Live Security Camera with AI Detection (3 min)
**Navigate to:** Live Camera (2nd icon - video camera)

**Demonstrate:**
1. Camera feed loads with AI detection
2. Move in front of camera
3. Show YOLO detection boxes appearing
4. Create "suspicious" behavior (rapid movement, loitering)
5. Point out color-coded threat levels:
   - 🟢 Green: Normal person detection
   - 🟣 Magenta: Objects detected
   - 🟡 Yellow: Low threat
   - 🟠 Orange: Medium threat
   - 🔴 Red: High threat

**Show backend terminal:**
```
✓ CV Engine loaded successfully
📸 Screenshot captured: threat_screenshots/threat_YYYYMMDD_HHMMSS.jpg
```

**Talking Points:**
> "Our AI-powered security system uses YOLOv8 for real-time person and object detection. It automatically captures screenshots when suspicious behavior is detected, providing visual evidence for security teams."

---

### Part 3: Inventory Management (2 min)
**Navigate to:** Inventory Check (3rd icon - clipboard)

**Highlight:**
- Live inventory status table
- Stock levels per location
- Low stock indicators (🔴 red badges)
- Auto-refresh every 5 seconds

**Talking Points:**
> "The system provides real-time visibility into stock levels across all warehouse locations. Low stock items are flagged automatically."

---

### Part 4: Smart Put-Away Workflow (3 min)
**Navigate to:** Put-Away (4th icon - package)

**Demonstrate:**
1. Scan product barcode (use: `PROD-001` for Laptop)
2. System shows:
   - Product details with image
   - AI-suggested storage location
   - Reason for suggestion (e.g., "Same category products stored here")
3. Confirm location by scanning QR (system auto-fills)
4. Enter quantity: `10`
5. Click "Confirm Put-Away"
6. Success notification appears

**Talking Points:**
> "Our smart put-away system uses AI to suggest optimal storage locations based on product category and current inventory distribution. This reduces put-away time and improves picking efficiency."

---

### Part 5: Pre-Inbound & Vehicle Tracking (2 min)
**Navigate to:** Inbound Tracking (5th icon - truck)

**Highlight:**
- Live vehicle tracking map (simulated GPS)
- In-transit shipments with ETA
- Real-time metrics:
  - Expected arrivals today
  - Vehicles in transit
  - Items pending receipt
- ASN (Advanced Shipping Notice) status

**Talking Points:**
> "Real-time visibility into inbound shipments helps us prepare for arrivals. The system tracks vehicles via GPS and displays expected arrival times."

---

### Part 6: Product Catalog (1 min)
**Navigate to:** Products (6th icon - box)

**Show:**
- Product grid with images
- Category filters
- Price and stock information
- Quick search functionality

**Talking Points:**
> "Complete product catalog with images, pricing, and real-time stock levels across all locations."

---

## Advanced Features (If Time Permits)

### API Documentation
Open in new tab: http://localhost:8000/docs

**Highlight:**
- RESTful API design
- Interactive Swagger documentation
- Available endpoints for integration

### Backend Features
**Show backend terminal:**
- API request logging
- Real-time CV processing logs
- Database query optimization

## Post-Demo Q&A Preparation

### Common Questions & Answers:

**Q: What camera hardware is supported?**
A: Any USB webcam or IP camera compatible with OpenCV (RTSP/HTTP streams)

**Q: How accurate is the AI detection?**
A: YOLOv8 achieves 95%+ accuracy for person detection, with configurable confidence thresholds

**Q: Can this scale to multiple warehouses?**
A: Yes - the architecture supports multi-location deployments with centralized management

**Q: What about integration with existing WMS/ERP?**
A: RESTful API enables seamless integration with SAP, Oracle, NetSuite, etc.

**Q: How are threat screenshots stored?**
A: Locally in `threat_screenshots/` folder with timestamps. Can be configured for cloud storage (S3, Azure Blob)

## Emergency Fixes During Demo

### Camera Not Working
```powershell
# Restart backend only
# Close Backend window, then:
cd backend
..\venv\Scripts\activate
python -m uvicorn app.main:app --reload
```

### Database Errors
```powershell
# Quick reset (in new terminal)
taskkill /F /IM python.exe
Remove-Item sql_app.db -Force
python -m backend.update_db
.\start_all.bat
```

### Frontend Won't Load
```powershell
# Restart frontend only
cd frontend
npm run dev
```

## Cleanup After Presentation

### 1. Stop All Services
Close all terminal windows

### 2. Optional: Preserve Demo Data
```powershell
# Backup database if needed
Copy-Item sql_app.db sql_app_demo_backup.db
```

### 3. Optional: Archive Threat Screenshots
```powershell
# Create timestamped archive
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
Compress-Archive -Path threat_screenshots\* -DestinationPath "demo_screenshots_$timestamp.zip"
```

## Tips for Smooth Presentation

✅ **DO:**
- Test camera 5 minutes before
- Have backend terminal visible for "wow factor"
- Use demo data (PROD-001 to PROD-005)
- Show screenshots folder to prove threat detection works
- Keep browser at 100% zoom for clarity

❌ **DON'T:**
- Close backend terminal during demo
- Try to fix database issues mid-presentation (use backup plan)
- Forget to demonstrate actual camera detection
- Rush through the put-away workflow (it's the most impressive part)

## Success Metrics
- ✅ All services start without errors
- ✅ Camera feed shows AI detection
- ✅ Put-away workflow completes successfully
- ✅ Threat screenshot captured during demo
- ✅ No database errors visible
