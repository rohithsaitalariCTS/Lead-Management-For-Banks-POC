
import json
import os
from database import SessionLocal, engine
from main import LeadDB # Import the ORM model

def seed_database():
    """Populates the MySQL database with leads from the synthetic_data.json file."""
    db = SessionLocal()
    
    # Check if the table is already populated
    if db.query(LeadDB).count() > 0:
        print("Database already contains data. Seeding skipped.")
        db.close()
        return

    print("Database is empty. Seeding data from synthetic_data.json...")

    try:
        # Construct an absolute path to the data file
        script_dir = os.path.dirname(__file__)
        data_file_path = os.path.join(script_dir, "synthetic_data.json")

        # Load data from the JSON file
        with open(data_file_path, "r") as f:
            leads_data = json.load(f)
        
        # Create a list of LeadDB objects
        leads_to_add = []
        for lead_data in leads_data:
            db_lead = LeadDB(
                id=lead_data['id'],
                name=lead_data['name'],
                fico_score=lead_data['fico_score'],
                annual_income=lead_data['annual_income'],
                zip_code=lead_data['zip_code'],
                product_interest=lead_data['product_interest']
            )
            leads_to_add.append(db_lead)
        
        # Add all leads to the session and commit
        db.add_all(leads_to_add)
        db.commit()
        print(f"Successfully seeded {len(leads_to_add)} leads into the database.")

    except FileNotFoundError:
        print(f"Error: {data_file_path} not found. Please generate it first.")
    except Exception as e:
        print(f"An error occurred during database seeding: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
