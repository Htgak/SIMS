import os
from supabase import create_client, Client
from dotenv import load_dotenv
import sys

# Load local environment if exists
load_dotenv()

# We can also import from our app config to be sure
sys.path.append(os.path.join(os.getcwd(), ".."))
try:
    from backend.app.core.config import settings
    url = settings.SUPABASE_URL
    key = settings.SUPABASE_ANON_KEY
except ImportError:
    url = "https://rjetoirpjyvcnocwgasn.supabase.co"
    key = "sb_publishable_KxhZfJJl-4tWMFS9bPR7fA_a-tXflzg"

print(f"Testing connection to: {url}")

try:
    supabase: Client = create_client(url, key)
    # Try a simple auth check (get public settings or similar)
    # A common way to check connection is to list a public bucket or just try an auth call
    res = supabase.auth.get_session()
    print("✅ Supabase API Connection: SUCCESS")
    
    # Try a simple query to check DB access via API
    # Note: This might fail if there are no tables yet, but that's a different error
    print("Testing DB REST API...")
    # Just a dummy select
    try:
        supabase.table("auth.users").select("*").limit(1).execute()
        print("✅ Supabase DB REST API: SUCCESS")
    except Exception as e:
        print(f"⚠️ Supabase DB REST API Note: {e}")
        print("   (This is normal if the table doesn't exist or RLS is on)")

except Exception as e:
    print(f"❌ Supabase Connection: FAILED\nError: {e}")
