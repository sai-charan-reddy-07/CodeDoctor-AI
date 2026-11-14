
from sqlalchemy import Column, Integer, String, Text, DateTime
from datetime import datetime, timezone

from database import Base


class Analysis(Base):
    __tablename__ = "analyses"

    id = Column(Integer, primary_key=True, index=True)
    language = Column(String(30), nullable=False)
    source_code = Column(Text, nullable=False)
    status = Column(String(30), default="pending")
    result = Column(Text, nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )
