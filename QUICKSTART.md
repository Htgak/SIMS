# Quick Start Guide - Shoplifting Detection Integration

## Installation & Setup

### 1. Database Setup
```bash
# Activate environment
.\\venv\\Scripts\\activate

# Run migration
python backend\\create_theft_table.py
```

### 2. Start Backend API
```bash
uvicorn backend.app.main:app --reload
```

### 3. Run CV System

**With Shoplifting Detection (Recommended):**
```bash
python cv_engine\\main_cv.py
```

**Basic Mode (QR Only):**
```bash
python cv_engine\\main_cv.py --no-shoplifting
```

## Controls

- `Q` - Quit
- `R` - Reset tracking data

## Testing

1. **QR Test**: Show QR code → Green box appears
2. **Person Test**: Stand in frame → Green box with ID
3. **Loitering Test**: Stand still 5+ seconds → Orange box (medium threat)
4. **Alert Test**: Near objects → Red box + API alert logged

## API Endpoints

- `GET /api/v1/theft-alerts/` - List all alerts
- `POST /api/v1/theft-alerts/` - Create alert (auto-called by CV)
- `PATCH /api/v1/theft-alerts/{id}` - Update status

Visit `http://localhost:8000/docs` for full API documentation.
