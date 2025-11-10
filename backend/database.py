from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# --- Database Configuration ---
# URL format: "mysql+pymysql://user:password@host:port/dbname"
DATABASE_URL = "mysql+pymysql://root:root@localhost:3306/lead_management_db"

# --- SQLAlchemy Engine Setup ---
engine = create_engine(
    DATABASE_URL
)

# --- Session Maker ---
# This is the factory for our database sessions
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# --- Declarative Base ---
# Our ORM models will inherit from this class
Base = declarative_base()
