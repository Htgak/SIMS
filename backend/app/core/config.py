from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Smart Inventory AI"
    PROJECT_VERSION: str = "0.1.0"
    API_V1_STR: str = "/api/v1"
    
    # Tracking
    # Use OpenStreetMap/OSRM (no API key required for low volume)

    # Database
    # Change line 9 & 17 to your real Supabase DB URI:
    # Copy the host exactly from your dashboard!
    SQLALCHEMY_DATABASE_URI: str = "postgresql://postgres.rjetoirpjyvcnocwgasn:avanik5524R@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres"

    # Supabase (Replace with your credentials)
    SUPABASE_URL: str = "https://rjetoirpjyvcnocwgasn.supabase.co"
    SUPABASE_ANON_KEY: str = "sb_publishable_KxhZfJJl-4tWMFS9bPR7fA_a-tXflzg"
    
    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()
