
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "CodeDoctor AI"
    APP_VERSION: str = "1.0.0"
    DATABASE_URL: str = "sqlite:///./codedoctor.db"
    DEBUG: bool = False
    FRONTEND_URL: str = "http://localhost:5174"

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )


settings = Settings()
