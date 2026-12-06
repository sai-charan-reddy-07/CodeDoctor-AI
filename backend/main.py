import json
from datetime import datetime, timezone

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database import engine, Base, get_db
from models import Analysis
from schemas import AnalysisCreate
from config import settings
from analyzer import analyze_code


Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    description="Intelligent Code Analysis and Debugging Platform",
    version=settings.APP_VERSION
)

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "https://codedoctor-ai-frontend.onrender.com"
]

if settings.FRONTEND_URL:
    allowed_origins.append(settings.FRONTEND_URL.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(set(allowed_origins)),
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"]
)


@app.get("/")
def home():
    return {
        "application": settings.APP_NAME,
        "status": "online",
        "message": "Welcome to CodeDoctor AI"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@app.post("/api/analyses")
def create_analysis(
    request: AnalysisCreate,
    db: Session = Depends(get_db)
):
    language = request.language.lower()

    if language not in ("python", "java"):
        raise HTTPException(
            status_code=400,
            detail="Currently supported languages: Python and Java"
        )

    result = analyze_code(language, request.source_code)

    analysis = Analysis(
        language=language,
        source_code=request.source_code,
        status="completed",
        result=json.dumps(result)
    )

    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    return {
        "id": analysis.id,
        "language": analysis.language,
        "status": analysis.status,
        "result": result
    }


@app.get("/api/analyses")
def get_analyses(db: Session = Depends(get_db)):
    records = (
        db.query(Analysis)
        .order_by(Analysis.id.desc())
        .limit(50)
        .all()
    )

    return [
        {
            "id": record.id,
            "language": record.language,
            "status": record.status,
            "result": json.loads(record.result) if record.result else None
        }
        for record in records
    ]