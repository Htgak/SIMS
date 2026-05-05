from backend.app.db.session import engine
from backend.app.db.base import Base
from backend.app.db import models # Import new models

def init_db():
    print("Creating new tables...")
    Base.metadata.create_all(bind=engine)
    print("Tables created.")

if __name__ == "__main__":
    init_db()
