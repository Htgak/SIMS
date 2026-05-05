from sqlalchemy import create_engine, text
from backend.app.core.config import settings

def test_connection():
    try:
        engine = create_engine(settings.SQLALCHEMY_DATABASE_URI)
        with engine.connect() as connection:
            result = connection.execute(text("SELECT 1"))
            print("Connection Successful:", result.fetchone()[0])
    except Exception as e:
        print("Connection Failed:", e)

if __name__ == "__main__":
    test_connection()
