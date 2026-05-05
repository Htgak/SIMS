# Smart Inventory AI (SIOML)

A high-tech inventory management system integrating **Machine Learning** for demand forecasting and **Computer Vision** for automated tracking and theft control.

## 🚀 Features
- **Smart Forecasting**: XGBoost-powered demand prediction and automatic reorder suggestions.
- **Vision Tracking**: Real-time product tracking using QR codes and YOLOv8 for object detection.
- **Theft Control**: Automated alerts for unauthorized stock movement.
- **Live Dashboard**: React-based UI for real-time stock monitoring and analytics.

## 🛠 Tech Stack
- **Backend**: FastAPI, PostgreSQL, SQLAlchemy
- **ML**: Scikit-Learn, XGBoost, Pandas
- **Vision**: OpenCV, Ultralytics YOLOv8
- **Frontend**: React, TailwindCSS, Recharts

## 📦 Setup & Installation

1. **Clone the repo**
   ```bash
   git clone <repo-url>
   cd SIOML
   ```

2. **Setup Python Environment**
   ```bash
   python -m venv venv
   .\venv\Scripts\activate
   pip install -r requirements.txt
   ```

3. **Run Backend**
   ```bash
   uvicorn backend.app.main:app --reload
   ```

4. **Run Computer Vision Engine**
   ```bash
   python cv_engine/main_cv.py
   ```
