# Smart Inventory AI (SIOML)

Smart Inventory AI is a full-stack warehouse and retail monitoring system with:
- FastAPI backend APIs
- React + Vite frontend dashboard
- Computer vision theft detection (RF-DETR + OpenCV)
- Inventory, inbound tracking, and analytics modules

## 1. Project Structure

```text
SIOML/
  backend/            FastAPI app, DB models, APIs, seeding
  frontend/           React + Vite dashboard
  cv_engine/          CV detection and shoplifting logic
  recordings/         Saved recordings served by backend
  threat_screenshots/ Threat snapshots served by backend
  start_all.bat       Starts backend + frontend
  requirements.txt    Python dependencies
```

## 2. Prerequisites

Install these first:
- Python 3.11+ (recommended 3.11)
- Node.js 20+ and npm
- PostgreSQL (or Supabase Postgres)
- Git
- Webcam (for live CV mode)

## 3. Clone Repository

```bash
git clone https://github.com/Htgak/SIMS.git
cd SIOML
```

## 4. Backend Setup (Python)

### Windows (PowerShell)

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install -r requirements.txt
```

### macOS/Linux (bash)

```bash
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

## 5. Frontend Setup (React)

```bash
cd frontend
npm install
cd ..
```

## 6. Environment Configuration

Create a `.env` file in the repository root (`SIOML/.env`).

```env
# Backend
SQLALCHEMY_DATABASE_URI=postgresql://<user>:<password>@<host>:<port>/<database>
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<your-supabase-anon-key>

# Optional CV tuning
RFDETR_VARIANT=nano
CV_CONF_THRESHOLD=0.25
CV_INFERENCE_IMGSZ=384

# Frontend (used by Vite)
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>
```

Notes:
- Backend reads `.env` via `pydantic-settings`.
- Frontend reads `VITE_*` variables.
- If you skip `.env`, built-in fallback values may be used, but setting your own values is strongly recommended.

## 7. Database Setup

### 7.1 Create tables

From repository root:

```bash
python backend/create_theft_table.py
```

This initializes/updates tables through SQLAlchemy metadata.

### 7.2 Optional: seed demo data

```bash
python -m backend.seed_data
```

This resets schema and inserts demo products, locations, inventory, shipment data, and theft events.

## 8. Model Files (Required for CV)

`cv_engine` expects RF-DETR weights at:

```text
cv_engine/models/rf-detr-nano.pth
```

Current project already uses this file locally. If missing, place the correct weight file in the path above before running CV.

## 9. Run the System

Use 3 terminals from repository root.

### Terminal A: Backend API

```bash
uvicorn backend.app.main:app --reload
```

Backend URLs:
- API root: `http://localhost:8000/`
- Swagger docs: `http://localhost:8000/docs`
- OpenAPI JSON: `http://localhost:8000/api/v1/openapi.json`

### Terminal B: Frontend Dashboard

```bash
cd frontend
npm run dev
```

Frontend URL (default):
- `http://localhost:5173`

### Terminal C: CV Engine (optional but recommended)

Advanced mode (shoplifting detection ON):

```bash
python cv_engine/main_cv.py
```

Basic mode (shoplifting detection OFF):

```bash
python cv_engine/main_cv.py --no-shoplifting
```

Use another camera index if needed:

```bash
python cv_engine/main_cv.py --camera 1
```

Controls in CV window:
- `Q` quit
- `R` reset tracking state

## 10. One-Click Start (Windows)

You can launch backend + frontend together:

```bat
start_all.bat
```

Then start CV manually in another terminal if needed.

## 11. API Modules

Main API prefix: `/api/v1`

Key groups:
- `/products`
- `/inventory`
- `/dashboard`
- `/ml`
- `/wms`
- `/inbound`
- `/camera`
- `/theft-alerts`

## 12. Quick Verification Checklist

1. Backend runs without DB connection errors.
2. `http://localhost:8000/docs` opens.
3. Frontend loads at `http://localhost:5173`.
4. CV window opens and camera frames render.
5. Threat screenshots appear in `threat_screenshots/` when high-risk behavior is detected.
6. Theft alerts are visible through `GET /api/v1/theft-alerts/`.

## 13. Troubleshooting

### Port already in use
- Backend port conflict:
  ```bash
  uvicorn backend.app.main:app --reload --port 8001
  ```
- Frontend port conflict:
  ```bash
  cd frontend
  npm run dev -- --port 5174
  ```

### Camera open failure
- Try another camera index: `--camera 1` or `--camera 2`
- Close other apps using webcam

### Missing RF-DETR weight file
- Ensure `cv_engine/models/rf-detr-nano.pth` exists
- Verify filename matches selected `RFDETR_VARIANT`

### Database connection issues
- Recheck `SQLALCHEMY_DATABASE_URI` in `.env`
- Confirm host, port, username, password, and network access

## 14. Development Commands

### Backend tests/scripts (examples)

```bash
python backend/test_db_connection.py
python backend/test_supabase.py
python test_model.py
```

### Frontend lint

```bash
cd frontend
npm run lint
```

## 15. Git Workflow (Push Your Changes)

```bash
git status
git add .
git commit -m "Update README with full installation and run guide"
git push origin main
```

## 16. License

Add your preferred license file (for example `MIT`) if this project will be distributed publicly.
