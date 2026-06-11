import json
from datetime import datetime
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, Boolean
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

import os
import shutil

# Determine if we are running in Vercel
IS_VERCEL = os.environ.get("VERCEL") == "1" or os.environ.get("VERCEL_ENV") is not None

if IS_VERCEL:
    DATABASE_PATH = "/tmp/passport_dashboard.db"
    # Copy from the package folder if it doesn't exist in /tmp
    if not os.path.exists(DATABASE_PATH):
        current_dir = os.path.dirname(os.path.abspath(__file__))
        src_db = os.path.join(current_dir, "passport_dashboard.db")
        if os.path.exists(src_db):
            try:
                shutil.copy2(src_db, DATABASE_PATH)
                print(f"Copied base database to {DATABASE_PATH}")
            except Exception as e:
                print(f"Error copying database: {e}")
        else:
            print(f"Source database not found at {src_db}")
    DATABASE_URL = f"sqlite:///{DATABASE_PATH}"
else:
    DATABASE_URL = "sqlite:///./passport_dashboard.db"

engine = create_engine(
    DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class Post(Base):
    __tablename__ = "posts"

    id = Column(Integer, primary_key=True, index=True)
    platform = Column(String, index=True)          # twitter, reddit, facebook, instagram, linkedin, youtube, tiktok
    post_id = Column(String, unique=True, index=True) # Unique ID from the platform
    username = Column(String)
    user_handle = Column(String)
    content = Column(Text)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    language = Column(String, default="english")
    region = Column(String, default="Global")
    likes = Column(Integer, default=0)
    shares = Column(Integer, default=0)
    comments = Column(Integer, default=0)
    sentiment = Column(String, default="Neutral")    # Positive, Neutral, Negative
    category = Column(String, default="Personal Experiences", index=True) # Topical categories
    summary = Column(Text)
    cluster_id = Column(Integer, nullable=True, index=True) # Groups duplicate/similar posts
    is_gibberish = Column(Boolean, default=False)
    
    # Store translations as a JSON-string in the database: e.g. {"hindi": "...", "punjabi": "..."}
    translations_json = Column(Text, default="{}")

    def to_dict(self):
        """Helper to convert ORM model to dictionary."""
        return {
            "id": self.id,
            "platform": self.platform,
            "post_id": self.post_id,
            "username": self.username,
            "user_handle": self.user_handle,
            "content": self.content,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "language": self.language,
            "region": self.region,
            "likes": self.likes,
            "shares": self.shares,
            "comments": self.comments,
            "sentiment": self.sentiment,
            "category": self.category,
            "summary": self.summary,
            "cluster_id": self.cluster_id,
            "is_gibberish": self.is_gibberish,
            "translations": json.loads(self.translations_json or "{}")
        }

def init_db():
    """Initializes the database tables."""
    Base.metadata.create_all(bind=engine)

def get_db():
    """Dependency for getting a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
