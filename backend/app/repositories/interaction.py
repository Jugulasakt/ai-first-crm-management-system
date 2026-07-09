from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
from datetime import datetime
import json
from app.models.interaction import Interaction, InteractionHistory, FollowUp
from app.schemas.interaction import InteractionCreate, InteractionUpdate

class InteractionRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, interaction_id: int) -> Optional[Interaction]:
        return self.db.query(Interaction).filter(Interaction.id == interaction_id).first()

    def list_interactions(self, doctor_id: Optional[int] = None, skip: int = 0, limit: int = 100) -> List[Interaction]:
        query = self.db.query(Interaction)
        if doctor_id:
            query = query.filter(Interaction.doctor_id == doctor_id)
        return query.order_by(Interaction.meeting_date.desc()).offset(skip).limit(limit).all()

    def create(self, interaction_in: InteractionCreate, creator_id: int) -> Interaction:
        # Serialize lists to string JSON
        db_interaction = Interaction(
            doctor_id=interaction_in.doctor_id,
            created_by=creator_id,
            meeting_date=interaction_in.meeting_date or datetime.utcnow(),
            meeting_time=interaction_in.meeting_time,
            location=interaction_in.location,
            purpose=interaction_in.purpose,
            products_discussed=json.dumps(interaction_in.products_discussed),
            competitor_products=json.dumps(interaction_in.competitor_products),
            doctor_feedback=interaction_in.doctor_feedback,
            doctor_sentiment=interaction_in.doctor_sentiment,
            next_follow_up_date=interaction_in.next_follow_up_date,
            follow_up_notes=interaction_in.follow_up_notes,
            prescription_potential=interaction_in.prescription_potential,
            priority=interaction_in.priority,
            action_items=json.dumps(interaction_in.action_items),
            meeting_summary=interaction_in.meeting_summary,
            representative_notes=interaction_in.representative_notes,
            status=interaction_in.status or "Submitted"
        )
        self.db.add(db_interaction)
        self.db.commit()
        self.db.refresh(db_interaction)
        return db_interaction

    def update(self, db_obj: Interaction, obj_in: InteractionUpdate, modifier_id: int) -> Interaction:
        # Detect changed fields for audit trail
        updates = obj_in.model_dump(exclude_unset=True)
        changed_fields = {}
        
        for field, new_val in updates.items():
            # Get old value
            old_val = getattr(db_obj, field)
            
            # Special comparison for lists stored as JSON strings
            if field in ['products_discussed', 'competitor_products', 'action_items']:
                old_val_list = json.loads(old_val) if old_val else []
                if old_val_list != new_val:
                    changed_fields[field] = {"old": old_val_list, "new": new_val}
                    setattr(db_obj, field, json.dumps(new_val))
            else:
                if old_val != new_val:
                    # Handle datetime string representations
                    if isinstance(old_val, datetime):
                        old_val_str = old_val.isoformat()
                        new_val_str = new_val.isoformat() if isinstance(new_val, datetime) else new_val
                        if old_val_str != new_val_str:
                            changed_fields[field] = {"old": old_val_str, "new": new_val_str}
                            setattr(db_obj, field, new_val)
                    else:
                        changed_fields[field] = {"old": old_val, "new": new_val}
                        setattr(db_obj, field, new_val)
                        
        if changed_fields:
            # Save audit log
            audit = InteractionHistory(
                interaction_id=db_obj.id,
                changed_fields=json.dumps(changed_fields),
                modified_by=modifier_id,
                modified_at=datetime.utcnow()
            )
            self.db.add(audit)
            db_obj.updated_at = datetime.utcnow()
            self.db.commit()
            self.db.refresh(db_obj)
            
        return db_obj

    def add_follow_up(self, interaction_id: int, doctor_id: int, reminder_date: datetime, email_content: str) -> FollowUp:
        follow_up = FollowUp(
            interaction_id=interaction_id,
            doctor_id=doctor_id,
            reminder_date=reminder_date,
            email_content=email_content,
            status="Pending",
            scheduled_at=datetime.utcnow()
        )
        self.db.add(follow_up)
        self.db.commit()
        self.db.refresh(follow_up)
        return follow_up
        
    def list_follow_ups(self) -> List[FollowUp]:
        return self.db.query(FollowUp).order_by(FollowUp.reminder_date.asc()).all()
