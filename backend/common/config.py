import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[1]
# Force this project's .env to override machine-level env vars so the app uses
# the exact Mongo URI configured for this workspace.
load_dotenv(BASE_DIR / ".env", override=True)


@dataclass
class Settings:
    mongo_uri: str = os.getenv(
        "MONGO_URI",
        "mongodb+srv://madhu:Madhu%233134@cluster0.j7xazhb.mongodb.net/booking_super_app",
    )
    mongo_db_name: str = os.getenv("MONGO_DB_NAME", "booking_super_app")
    jwt_secret: str = os.getenv("JWT_SECRET", "replace-me")
    jwt_algorithm: str = os.getenv("JWT_ALGORITHM", "HS256")
    jwt_exp_minutes: int = int(os.getenv("JWT_EXP_MINUTES", "180"))
    mongo_tls_ca_file: str = os.getenv("MONGO_TLS_CA_FILE", "certs/mongodb-ca.pem")
    cors_origins: list[str] = field(
        default_factory=lambda: [
            origin.strip()
            for origin in os.getenv(
                "CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173",
            ).split(",")
            if origin.strip()
        ]
    )


settings = Settings()
