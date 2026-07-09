from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from typing import List, Optional
from app.models.doctor import Doctor
from app.schemas.doctor import DoctorCreate

class DoctorRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, doctor_id: int) -> Doctor:
        return self.db.query(Doctor).filter(Doctor.id == doctor_id).first()

    def list_doctors(self, skip: int = 0, limit: int = 100, search: Optional[str] = None) -> List[Doctor]:
        query = self.db.query(Doctor)
        if search:
            query = query.filter(
                or_(
                    Doctor.name.ilike(f"%{search}%"),
                    Doctor.hospital.ilike(f"%{search}%"),
                    Doctor.specialization.ilike(f"%{search}%")
                )
            )
        return query.offset(skip).limit(limit).all()

    def get_by_name_and_hospital(self, name: str, hospital: str) -> Doctor:
        return self.db.query(Doctor).filter(
            Doctor.name.ilike(name),
            Doctor.hospital.ilike(hospital)
        ).first()

    def create(self, doctor_in: DoctorCreate) -> Doctor:
        db_doctor = Doctor(**doctor_in.model_dump())
        self.db.add(db_doctor)
        self.db.commit()
        self.db.refresh(db_doctor)
        return db_doctor

    def get_recommendations(self, limit: int = 5) -> List[Doctor]:
        # Recommend doctors sorted by Priority (High to Low), Potential Score (High to Low), and distance (Low to High)
        # In SQLite/MySQL, we can query order by priority desc (High -> Medium -> Low), potential_score desc, distance asc
        # Let's write query ordering
        return self.db.query(Doctor).order_by(
            # Order priority: 'High' first
            desc(Doctor.priority == 'High'),
            desc(Doctor.priority == 'Medium'),
            desc(Doctor.potential_score),
            Doctor.distance_from_rep.asc()
        ).limit(limit).all()
