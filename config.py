"""
Application configuration loaded from environment variables.
"""

from pydantic_settings import BaseSettings
from dotenv import load_dotenv

load_dotenv()


class Settings(BaseSettings):
    MONGODB_URI: str
    DATABASE_NAME: str = "adaptive_testing"
    HF_TOKEN: str = ""
    MAX_QUESTIONS: int = 12
    TARGET_STANDARD_ERROR: float = 0.3

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
