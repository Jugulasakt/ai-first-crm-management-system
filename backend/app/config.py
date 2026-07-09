import os
from pydantic_settings import BaseSettings, SettingsConfigDict  # pyrefly: ignore [missing-import]
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "AI-First CRM HCP Module"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "supersecretjwtkeyforhcpmodulepleasechangeinproduction"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # Database - Default to SQLite locally inside backend folder if no URL is provided
    DATABASE_URL: str = "sqlite:///./hcp_crm.db"
    
    # AI Config
    GROQ_API_KEY: Optional[str] = None
    PRIMARY_MODEL: str = "gemma2-9b-it"
    SECONDARY_MODEL: str = "llama-3.3-70b-versatile"
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )

settings = Settings()
