---
description: Fix database schema and enable live camera feed
---

# Fix Database Schema and Enable Live Camera Feed

This workflow fixes the "no such column: products.barcode" error and enables the live camera feed with AI detection.

## Prerequisites
Make sure you're in the project root directory: `d:\Projects\SIOML`

## Steps

### 1. Stop All Running Services
Close ALL terminal windows:
- Close "Backend - FastAPI" window
- Close "Frontend - React" window
- Close any other Python/Node processes

**Verify all closed:**
```powershell
# Check if any processes are still using port 8000
Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue
```

### 2. Delete Old Database
// turbo
```powershell
Remove-Item sql_app.db -Force -ErrorAction SilentlyContinue
```

### 3. Activate Virtual Environment
```powershell
.\venv\Scripts\Activate.ps1
```

### 4. Recreate Database with New Schema
// turbo
```powershell
python -m backend.update_db
```

You should see output confirming tables were created.

### 5. Seed Database with Test Data (Optional)
```powershell
python -c "import sys; sys.path.insert(0, '.'); exec(open('backend/seed_data.py').read())"
```

### 6. Start All Services
// turbo
```powershell
.\start_all.bat
```

This will start:
- Backend API (port 8000)
- Frontend Dashboard (port 5173)

**Note:** CV Engine is NOT started separately - the backend handles camera access directly.

### 7. Verify Camera Feed is Working

Open your browser to: `http://localhost:5173`

Click the **Live Camera** button (2nd icon in sidebar, video camera icon)

**Expected Results:**
- ✅ Status shows "Live" (green)
- ✅ Video stream displays from camera
- ✅ YOLO detection boxes appear around people/objects
- ✅ Color-coded boxes (Green: person, Magenta: objects, Red/Orange/Yellow: threat levels)

**Check Backend Terminal for:**
```
✓ CV Engine loaded successfully for streaming
Starting camera stream...
```

### 8. Verify Threat Detection

Move in front of the camera and create suspicious behavior (loitering, rapid movements):

**Check for:**
- 📸 Screenshot saved in `threat_screenshots/` folder
- Backend log shows: `📸 Screenshot captured: threat_screenshots/threat_YYYYMMDD_HHMMSS.jpg`

## Troubleshooting

### Camera Shows Blank Screen
**Check:**
1. Backend terminal shows `"Starting camera stream..."`
2. No other app is using the camera (close Zoom, Teams, etc.)
3. Browser console for errors (F12 → Console tab)

### Database Still Locked
**Solution:**
```powershell
# Force kill Python processes
taskkill /F /IM python.exe
# Wait 2 seconds
Start-Sleep -Seconds 2
# Try deleting database again
Remove-Item sql_app.db -Force
```

### Port Already in Use
**Solution:**
```powershell
# Kill process on port 8000
Get-NetTCPConnection -LocalPort 8000 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
# Kill process on port 5173
Get-NetTCPConnection -LocalPort 5173 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

## Success Criteria
- ✅ No database errors in backend terminal
- ✅ Frontend loads without 500 errors
- ✅ Live Camera page shows video stream
- ✅ AI detection boxes visible on video
- ✅ Threat screenshots captured automatically
