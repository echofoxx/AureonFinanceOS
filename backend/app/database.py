import os
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker, declarative_base

DB_PATH = os.environ.get("AUREON_DB_PATH") or os.environ.get("WEALTHPATH_DB_PATH", "/data/aureon.db")
DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)


@event.listens_for(engine, "connect")
def _set_sqlite_pragma(dbapi_connection, connection_record):
    # SQLite does not enforce foreign keys by default -- turn it on per-connection
    # so that e.g. a debt's secured_by_asset_id is guaranteed to reference a real
    # asset row (or NULL), the same integrity guarantee the frontend already
    # relies on for the Money Map and equity calculations.
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
