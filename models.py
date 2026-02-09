from datetime import datetime
from flask_sqlalchemy import SQLAlchemy

# Initialize SQLAlchemy (we'll connect it to Flask in app.py)
db = SQLAlchemy()


class Job(db.Model):
    """
    Job Application Model
    Represents a single job application entry
    """
    __tablename__ = 'jobs'
    
    # Primary key - unique ID for each job application
    id = db.Column(db.Integer, primary_key=True)
    
    # Company and job information
    company_name = db.Column(db.String(100), nullable=False)
    job_title = db.Column(db.String(100), nullable=False)
    
    # Application status - must be one of these values
    status = db.Column(
        db.String(20), 
        nullable=False,
        default='Applied'
    )
    
    # Optional notes about the application
    notes = db.Column(db.Text, nullable=True)
    
    # When the application was submitted
    application_date = db.Column(db.Date, nullable=False, default=datetime.utcnow)
    
    # Automatically track when record was created/updated
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    
    def to_dict(self):
        """
        Convert the Job object to a dictionary (for JSON responses)
        This makes it easy to send data to the frontend
        """
        return {
            'id': self.id,
            'company_name': self.company_name,
            'job_title': self.job_title,
            'status': self.status,
            'notes': self.notes,
            'application_date': self.application_date.strftime('%Y-%m-%d'),
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'updated_at': self.updated_at.strftime('%Y-%m-%d %H:%M:%S')
        }
    
    
    def __repr__(self):
        """
        String representation for debugging
        """
        return f'<Job {self.company_name} - {self.job_title}>'