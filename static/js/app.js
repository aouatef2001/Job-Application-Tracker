// ============================================
// GLOBAL STATE
// ============================================

let allJobs = []; // Store all jobs from the server
let currentEditId = null; // Track which job we're editing (null = adding new)

// ============================================
// DOM ELEMENTS
// ============================================

const addJobBtn = document.getElementById('addJobBtn');
const jobModal = document.getElementById('jobModal');
const closeModal = document.querySelector('.close');
const cancelBtn = document.getElementById('cancelBtn');
const jobForm = document.getElementById('jobForm');
const jobsContainer = document.getElementById('jobsContainer');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const toast = document.getElementById('toast');
const modalTitle = document.getElementById('modalTitle');

// ============================================
// INITIALIZE APP
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    loadJobs(); // Load jobs when page loads
    setupEventListeners();
    setDefaultDate(); // Set today's date in the form
});

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
    // Open modal to add new job
    addJobBtn.addEventListener('click', openAddModal);
    
    // Close modal
    closeModal.addEventListener('click', closeJobModal);
    cancelBtn.addEventListener('click', closeJobModal);
    
    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === jobModal) {
            closeJobModal();
        }
    });
    
    // Form submission
    jobForm.addEventListener('submit', handleFormSubmit);
    
    // Search and filter
    searchInput.addEventListener('input', filterJobs);
    statusFilter.addEventListener('change', filterJobs);
}

// ============================================
// MODAL FUNCTIONS
// ============================================

function openAddModal() {
    currentEditId = null; // Reset edit mode
    modalTitle.textContent = 'Add New Application';
    jobForm.reset();
    setDefaultDate();
    jobModal.classList.add('active');
}

function openEditModal(job) {
    currentEditId = job.id;
    modalTitle.textContent = 'Edit Application';
    
    // Populate form with job data
    document.getElementById('jobId').value = job.id;
    document.getElementById('companyName').value = job.company_name;
    document.getElementById('jobTitle').value = job.job_title;
    document.getElementById('status').value = job.status;
    document.getElementById('applicationDate').value = job.application_date;
    document.getElementById('notes').value = job.notes || '';
    
    jobModal.classList.add('active');
}

function closeJobModal() {
    jobModal.classList.remove('active');
    jobForm.reset();
    currentEditId = null;
}

function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('applicationDate').value = today;
}

// ============================================
// API CALLS (AJAX with fetch)
// ============================================

// Load all jobs from the server
async function loadJobs() {
    try {
        const response = await fetch('/api/jobs');
        const data = await response.json();
        
        if (data.success) {
            allJobs = data.jobs;
            displayJobs(allJobs);
            updateStats(allJobs);
        } else {
            showToast('Failed to load jobs', 'error');
        }
    } catch (error) {
        console.error('Error loading jobs:', error);
        showToast('Error loading jobs', 'error');
    }
}

// Create or update a job
async function handleFormSubmit(e) {
    e.preventDefault();
    
    // Collect form data
    const jobData = {
        company_name: document.getElementById('companyName').value.trim(),
        job_title: document.getElementById('jobTitle').value.trim(),
        status: document.getElementById('status').value,
        application_date: document.getElementById('applicationDate').value,
        notes: document.getElementById('notes').value.trim()
    };
    
    try {
        let response;
        
        if (currentEditId) {
            // UPDATE existing job
            response = await fetch(`/api/jobs/${currentEditId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(jobData)
            });
        } else {
            // CREATE new job
            response = await fetch('/api/jobs', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(jobData)
            });
        }
        
        const data = await response.json();
        
        if (data.success) {
            showToast(data.message, 'success');
            closeJobModal();
            loadJobs(); // Reload jobs to show the new/updated one
        } else {
            showToast(data.error || 'Failed to save job', 'error');
        }
    } catch (error) {
        console.error('Error saving job:', error);
        showToast('Error saving job', 'error');
    }
}

// Delete a job
async function deleteJob(jobId, companyName) {
    // Confirm before deleting
    if (!confirm(`Are you sure you want to delete the application for ${companyName}?`)) {
        return;
    }
    
    try {
        const response = await fetch(`/api/jobs/${jobId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast(data.message, 'success');
            loadJobs(); // Reload jobs to remove the deleted one
        } else {
            showToast(data.error || 'Failed to delete job', 'error');
        }
    } catch (error) {
        console.error('Error deleting job:', error);
        showToast('Error deleting job', 'error');
    }
}

// ============================================
// DISPLAY FUNCTIONS
// ============================================

function displayJobs(jobs) {
    // Clear container
    jobsContainer.innerHTML = '';
    
    if (jobs.length === 0) {
        // Show empty state
        emptyState.style.display = 'block';
        jobsContainer.style.display = 'none';
    } else {
        // Hide empty state
        emptyState.style.display = 'none';
        jobsContainer.style.display = 'grid';
        
        // Create job cards
        jobs.forEach(job => {
            const jobCard = createJobCard(job);
            jobsContainer.appendChild(jobCard);
        });
    }
}

function createJobCard(job) {
    const card = document.createElement('div');
    card.className = 'job-card';
    
    // Format date nicely
    const date = new Date(job.application_date);
    const formattedDate = date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
    
    // Get status badge class
    const statusClass = `status-${job.status.toLowerCase()}`;
    
    card.innerHTML = `
        <div class="job-card-header">
            <h3 class="job-company">${escapeHtml(job.company_name)}</h3>
            <p class="job-title">${escapeHtml(job.job_title)}</p>
            <p class="job-date">${formattedDate}</p>
        </div>
        
        <span class="status-badge ${statusClass}">${job.status}</span>
        
        ${job.notes ? `<p class="job-notes">${escapeHtml(job.notes)}</p>` : ''}
        
        <div class="job-actions">
            <button class="btn btn-edit" onclick="editJob(${job.id})">Edit</button>
            <button class="btn btn-delete" onclick="deleteJobHandler(${job.id}, '${escapeHtml(job.company_name)}')">Delete</button>
        </div>
    `;
    
    return card;
}

// Helper function to prevent XSS attacks
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// STATS FUNCTIONS
// ============================================

function updateStats(jobs) {
    const stats = {
        total: jobs.length,
        applied: jobs.filter(j => j.status === 'Applied').length,
        interview: jobs.filter(j => j.status === 'Interview').length,
        offer: jobs.filter(j => j.status === 'Offer').length
    };
    
    document.getElementById('totalJobs').textContent = stats.total;
    document.getElementById('appliedCount').textContent = stats.applied;
    document.getElementById('interviewCount').textContent = stats.interview;
    document.getElementById('offerCount').textContent = stats.offer;
}

// ============================================
// FILTER FUNCTIONS
// ============================================

function filterJobs() {
    const searchTerm = searchInput.value.toLowerCase();
    const statusValue = statusFilter.value;
    
    let filteredJobs = allJobs;
    
    // Filter by status
    if (statusValue) {
        filteredJobs = filteredJobs.filter(job => job.status === statusValue);
    }
    
    // Filter by search term
    if (searchTerm) {
        filteredJobs = filteredJobs.filter(job => 
            job.company_name.toLowerCase().includes(searchTerm) ||
            job.job_title.toLowerCase().includes(searchTerm)
        );
    }
    
    displayJobs(filteredJobs);
}

// ============================================
// TOAST NOTIFICATION
// ============================================

function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ============================================
// GLOBAL FUNCTIONS (called from HTML onclick)
// ============================================

function editJob(jobId) {
    const job = allJobs.find(j => j.id === jobId);
    if (job) {
        openEditModal(job);
    }
}

function deleteJobHandler(jobId, companyName) {
    deleteJob(jobId, companyName);
}