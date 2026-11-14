
from pydantic import BaseModel, Field


class AnalysisCreate(BaseModel):
    language: str = Field(min_length=1, max_length=30)
    source_code: str = Field(min_length=1, max_length=50000)


class AnalysisResponse(BaseModel):
    id: int
    language: str
    status: str
    result: str | None = None

    class Config:
        from_attributes = True
