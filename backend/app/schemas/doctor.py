from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class DoctorBase(BaseModel):
    name: str
    hospital: str
    specialization: str
    location: Optional[str] = None
    potential_score: float = Field(default=50.0, ge=0.0, le=100.0)
    distance_from_rep: float = Field(default=0.0, ge=0.0)
    prescription_potential: str = "Medium"
    priority: str = "Medium"

class DoctorCreate(DoctorBase):
    pass

class DoctorResponse(DoctorBase):
    id: int
    last_meeting_date: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

class DoctorRecommendation(BaseModel):
    doctor: DoctorResponse
    recommendation_reason: str
    priority_rank: int
