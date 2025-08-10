"""
Configuration settings for the multi-agent investment analysis system
"""

import os
from typing import Optional
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    """Application settings"""
    
    # Server Configuration
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    DEBUG: bool = True
    
    # Google Gemini AI Configuration
    GOOGLE_GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-2.0-flash-exp"  # Using latest model with reasoning
    ENABLE_REASONING: bool = True
    
    # Multi-Agent System Configuration
    MAX_NEWS_ARTICLES: int = 20
    ANALYSIS_TIMEOUT: int = 60
    
    # Individual Agent Timeouts
    NEWS_AGENT_TIMEOUT: int = 30
    STOCK_AGENT_TIMEOUT: int = 15
    CORRELATION_AGENT_TIMEOUT: int = 10
    ANALYSIS_AGENT_TIMEOUT: int = 45
    
    # API Configuration
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "Investment Analysis Multi-Agent System"
    
    # Security Configuration
    SECRET_KEY: str = "your_secret_key_here"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # External APIs
    ALPHA_VANTAGE_API_KEY: Optional[str] = None
    FINNHUB_API_KEY: Optional[str] = None
    COINGECKO_API_KEY: Optional[str] = None
    FRED_API_KEY: Optional[str] = None
    
    # Logging Configuration
    LOG_LEVEL: str = "INFO"
    LOG_FILE: str = "logs/app.log"
    
    # CORS Configuration
    BACKEND_CORS_ORIGINS: list = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
    ]
    ALLOWED_ORIGINS: Optional[str] = None
    
    @property
    def is_gemini_configured(self) -> bool:
        """Check if Gemini AI is properly configured"""
        return bool(self.GOOGLE_GEMINI_API_KEY)
    
    @property
    def gemini_config(self) -> dict:
        """Get Gemini configuration for the agents"""
        return {
            "api_key": self.GOOGLE_GEMINI_API_KEY,
            "model": self.GEMINI_MODEL,
            "enable_reasoning": self.ENABLE_REASONING,
            "timeout": self.ANALYSIS_AGENT_TIMEOUT
        }
    
    class Config:
        env_file = ".env"  # Look for .env in backend-development directory
        case_sensitive = True
        extra = "allow"  # Allow extra fields from .env file

# Global settings instance
settings = Settings()

# Validate critical settings
if not settings.is_gemini_configured:
    print("⚠️  WARNING: Google Gemini API key not configured. AI features will be limited.")
else:
    print(f"✅ Google Gemini configured with model: {settings.GEMINI_MODEL}")
    if settings.ENABLE_REASONING:
        print("✅ Advanced reasoning enabled")

print(f"🚀 Server will run on {settings.HOST}:{settings.PORT}")
print(f"🤖 Multi-agent system configured with {settings.MAX_NEWS_ARTICLES} max news articles") 