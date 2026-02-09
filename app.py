from flask import Flask, render_template, request, jsonify
from models import db, Job
from datetime import datetime

# Initialize Flask app
app = Flask(__name__)

# Configuration
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///jobs.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Initialize database with app
db.init_app(app)


# Create tables before first request
with app.app_context():
    db.create_all()


# ============================================
# ROUTES
# ============================================

@app.route('/')
def index():
    """
    Serve the main dashboard page
    """
    return render_template('index.html')


@app.route('/api/jobs', methods=['GET'])
def get_jobs():
    """
    Get all jobs with optional filtering
    Query params:
    - status: filter by status (Applied, Interview, Rejected, Offer)
    - search: search in company_name or job_title
    """
    try:
        # Start with all jobs
        query = Job.query
        
        # Filter by status if provided
        status = request.args.get('status')
        if status:
            query = query.filter_by(status=status)
        
        # Search by company or job title if provided
        search = request.args.get('search')
        if search:
            search_pattern = f'%{search}%'
            query = query.filter(
                (Job.company_name.like(search_pattern)) | 
                (Job.job_title.like(search_pattern))
            )
        
        # Get all matching jobs, ordered by most recent first
        jobs = query.order_by(Job.application_date.desc()).all()
        
        # Convert to list of dictionaries
        jobs_list = [job.to_dict() for job in jobs]
        
        return jsonify({
            'success': True,
            'jobs': jobs_list,
            'count': len(jobs_list)
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@app.route('/api/jobs', methods=['POST'])
def create_job():
    """
    Create a new job application
    Expected JSON body:
    {
        "company_name": "Google",
        "job_title": "Junior Developer",
        "status": "Applied",
        "notes": "Optional notes",
        "application_date": "2026-02-08"
    }
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data.get('company_name') or not data.get('job_title'):
            return jsonify({
                'success': False,
                'error': 'Company name and job title are required'
            }), 400
        
        # Validate status
        valid_statuses = ['Applied', 'Interview', 'Rejected', 'Offer']
        status = data.get('status', 'Applied')
        if status not in valid_statuses:
            return jsonify({
                'success': False,
                'error': f'Status must be one of: {", ".join(valid_statuses)}'
            }), 400
        
        # Parse application date
        app_date = datetime.utcnow().date()
        if data.get('application_date'):
            try:
                app_date = datetime.strptime(data['application_date'], '%Y-%m-%d').date()
            except ValueError:
                return jsonify({
                    'success': False,
                    'error': 'Invalid date format. Use YYYY-MM-DD'
                }), 400
        
        # Create new job
        new_job = Job(
            company_name=data['company_name'],
            job_title=data['job_title'],
            status=status,
            notes=data.get('notes', ''),
            application_date=app_date
        )
        
        # Add to database
        db.session.add(new_job)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Job application created successfully',
            'job': new_job.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@app.route('/api/jobs/<int:job_id>', methods=['PUT'])
def update_job(job_id):
    """
    Update an existing job application
    Expected JSON body: same as create_job
    """
    try:
        job = Job.query.get(job_id)
        
        if not job:
            return jsonify({
                'success': False,
                'error': 'Job not found'
            }), 404
        
        data = request.get_json()
        
        # Validate status if provided
        if 'status' in data:
            valid_statuses = ['Applied', 'Interview', 'Rejected', 'Offer']
            if data['status'] not in valid_statuses:
                return jsonify({
                    'success': False,
                    'error': f'Status must be one of: {", ".join(valid_statuses)}'
                }), 400
        
        # Update fields if provided
        if 'company_name' in data:
            job.company_name = data['company_name']
        if 'job_title' in data:
            job.job_title = data['job_title']
        if 'status' in data:
            job.status = data['status']
        if 'notes' in data:
            job.notes = data['notes']
        if 'application_date' in data:
            try:
                job.application_date = datetime.strptime(data['application_date'], '%Y-%m-%d').date()
            except ValueError:
                return jsonify({
                    'success': False,
                    'error': 'Invalid date format. Use YYYY-MM-DD'
                }), 400
        
        # Commit changes
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Job application updated successfully',
            'job': job.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@app.route('/api/jobs/<int:job_id>', methods=['DELETE'])
def delete_job(job_id):
    """
    Delete a job application
    """
    try:
        job = Job.query.get(job_id)
        
        if not job:
            return jsonify({
                'success': False,
                'error': 'Job not found'
            }), 404
        
        db.session.delete(job)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Job application deleted successfully'
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


# ============================================
# RUN APP
# ============================================

if __name__ == '__main__':
    app.run(debug=True, port=5000)