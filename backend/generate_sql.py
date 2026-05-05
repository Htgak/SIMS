from sqlalchemy.schema import CreateTable
from sqlalchemy import create_engine
from backend.app.db.models import Base
from backend.app.db import models

def print_sql():
    # legitimate dummy engine for compilation
    engine = create_engine('postgresql://user:pass@localhost/db', strategy='mock', executor=lambda sql, *a, **kw: print(sql.compile(dialect=engine.dialect)))
    
    print("-- SQL DDL for Smart Inventory AI --")
    
    # Sort tables to handle foreign keys (naive sort for now, or just iterate metadata)
    # Metadata.sorted_tables provides topological sort
    for table in Base.metadata.sorted_tables:
        print(CreateTable(table).compile(engine))
        print(";")

if __name__ == "__main__":
    print_sql()
