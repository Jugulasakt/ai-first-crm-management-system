import sys
import os
from datetime import datetime, timedelta

# Add parent directory to path so app can be imported
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import engine, SessionLocal, Base
from app.models.user import User
from app.models.doctor import Doctor
from app.models.interaction import Interaction, FollowUp
from app.services.auth_service import get_password_hash
import json

def seed_db():
    # Automatically create PostgreSQL database if it doesn't exist
    from app.config import settings
    db_url = settings.DATABASE_URL
    if db_url.startswith("postgresql"):
        import psycopg2
        from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
        try:
            # Extract database name and connection parameters
            base_url, db_name = db_url.rsplit('/', 1)
            # Remove driver schema prefix
            user_part = base_url.split("://")[1]
            if "@" in user_part:
                credentials, host_port = user_part.split("@")
                user = credentials.split(":")[0]
                password = credentials.split(":")[1] if ":" in credentials else ""
            else:
                user = user_part
                password = ""
                host_port = "localhost"
                
            if ":" in host_port:
                host, port = host_port.split(":")
            else:
                host = host_port
                port = "5432"
                
            conn = psycopg2.connect(dbname="postgres", user=user, password=password, host=host, port=port)
            conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
            cursor = conn.cursor()
            cursor.execute(f"SELECT 1 FROM pg_catalog.pg_database WHERE datname = '{db_name}';")
            exists = cursor.fetchone()
            if not exists:
                print(f"Creating database '{db_name}'...")
                cursor.execute(f"CREATE DATABASE {db_name};")
            cursor.close()
            conn.close()
        except Exception as e:
            print(f"Database pre-creation check skipped: {e}. Attempting standard table creation.")

    print("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # 1. Create default Representative User
        print("Checking user data...")
        rep_user = db.query(User).filter(User.username == "rep_user").first()
        if not rep_user:
            print("Creating default sales representative user...")
            rep_user = User(
                username="rep_user",
                email="rep.user@pharmarep.com",
                hashed_password=get_password_hash("password123"),
                role="sales_rep",
                full_name="Alex Mercer"
            )
            db.add(rep_user)
            db.commit()
            db.refresh(rep_user)
            print("User created successfully.")
        else:
            print(f"Default user already exists: {rep_user.username}")
            
        # 2. Populate Doctors
        print("Checking doctor profiles...")
        if db.query(Doctor).count() == 0:
            print("Creating high-fidelity doctor profiles...")
            doctors = [
                Doctor(
                    name="Rajesh Kumar",
                    hospital="Apollo Hospital",
                    specialization="Cardiology",
                    location="City Center, Block A",
                    potential_score=92.5,
                    distance_from_rep=1.2,
                    prescription_potential="High",
                    priority="High",
                    last_meeting_date=datetime.utcnow() - timedelta(days=12)
                ),
                Doctor(
                    name="Ananya Sharma",
                    hospital="Fortis Healthcare",
                    specialization="Endocrinology",
                    location="North District, Sector 5",
                    potential_score=85.0,
                    distance_from_rep=4.8,
                    prescription_potential="High",
                    priority="High",
                    last_meeting_date=datetime.utcnow() - timedelta(days=34)
                ),
                Doctor(
                    name="Vikram Patel",
                    hospital="Max Super Specialty",
                    specialization="Neurology",
                    location="West End Plaza",
                    potential_score=78.0,
                    distance_from_rep=3.5,
                    prescription_potential="Medium",
                    priority="Medium",
                    last_meeting_date=datetime.utcnow() - timedelta(days=4)
                ),
                Doctor(
                    name="Meera Sen",
                    hospital="Apollo Clinic",
                    specialization="Pediatrics",
                    location="Metropolitan Area",
                    potential_score=60.0,
                    distance_from_rep=2.1,
                    prescription_potential="Low",
                    priority="Medium",
                    last_meeting_date=None
                ),
                Doctor(
                    name="Sanjay Reddy",
                    hospital="Care Cardiac Center",
                    specialization="Cardiology",
                    location="South Bypass Road",
                    potential_score=88.0,
                    distance_from_rep=8.3,
                    prescription_potential="High",
                    priority="Medium",
                    last_meeting_date=datetime.utcnow() - timedelta(days=60)
                )
            ]
            db.add_all(doctors)
            db.commit()
            print(f"{len(doctors)} doctors seeded.")
        else:
            print("Doctor profiles already present.")
            
        # 3. Add default interactions to demonstrate history and charts
        print("Checking past interaction logs...")
        if db.query(Interaction).count() == 0:
            print("Creating demonstration visit logs...")
            doc_kumar = db.query(Doctor).filter(Doctor.name == "Rajesh Kumar").first()
            doc_patel = db.query(Doctor).filter(Doctor.name == "Vikram Patel").first()
            
            # Kumar visit
            int1 = Interaction(
                doctor_id=doc_kumar.id,
                created_by=rep_user.id,
                meeting_date=datetime.utcnow() - timedelta(days=12),
                meeting_time="02:30 PM",
                location="Apollo Hospital, Room 302",
                purpose="Product Launch Presentation",
                products_discussed=json.dumps(["Lipitor", "Ecosprin"]),
                competitor_products=json.dumps(["Zocor"]),
                doctor_feedback="Doctor was highly interested in the lipid lowering efficacy data of Lipitor. Requested dosage brochures.",
                doctor_sentiment="Positive",
                next_follow_up_date=datetime.utcnow() + timedelta(days=2),
                follow_up_notes="Deliver dose guidelines and samples.",
                prescription_potential="High",
                priority="High",
                action_items=json.dumps(["Deliver brochures", "Follow up via email"]),
                meeting_summary="Successful presentation. Doctor showed high prescription intent for cardiovascular patients.",
                representative_notes="Pre-visit call went well. Needs clinical trial data.",
                status="Submitted"
            )
            db.add(int1)
            
            # Patel visit
            int2 = Interaction(
                doctor_id=doc_patel.id,
                created_by=rep_user.id,
                meeting_date=datetime.utcnow() - timedelta(days=4),
                meeting_time="11:15 AM",
                location="Max Super Specialty, OPD 3",
                purpose="Standard Follow Up",
                products_discussed=json.dumps(["Ecosprin"]),
                competitor_products=json.dumps([]),
                doctor_feedback="Doctor feedback was neutral. Standard prescribing habit continues.",
                doctor_sentiment="Neutral",
                next_follow_up_date=datetime.utcnow() + timedelta(days=10),
                follow_up_notes="Routine check in.",
                prescription_potential="Medium",
                priority="Medium",
                action_items=json.dumps([]),
                meeting_summary="Routine follow up regarding Ecosprin safety index.",
                representative_notes="Spoke briefly during break.",
                status="Submitted"
            )
            db.add(int2)
            db.commit()
            print("Visit logs seeded successfully.")
        else:
            print("Interaction logs already present.")
            
    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()
        print("Database seeding operation complete.")

if __name__ == "__main__":
    seed_db()
