from sqlalchemy import create_engine  # pyrefly: ignore [missing-import]
from sqlalchemy.orm import declarative_base, sessionmaker  # pyrefly: ignore [missing-import]
from app.config import settings  # pyrefly: ignore [missing-import]

# Adjust connection arguments if SQLite is used
connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    echo=False
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
