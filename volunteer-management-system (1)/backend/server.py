from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
security = HTTPBearer()

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    password: str
    role: str  # 'admin' or 'volunteer'
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    role: str = "volunteer"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class ForgotPassword(BaseModel):
    email: EmailStr

class VolunteerProfile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    full_name: str
    email: EmailStr
    phone: Optional[str] = None
    skills: List[str] = []
    availability: str = ""
    past_projects: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class VolunteerProfileCreate(BaseModel):
    full_name: str
    phone: Optional[str] = None
    skills: List[str] = []
    availability: str = ""

class VolunteerProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    skills: Optional[List[str]] = None
    availability: Optional[str] = None

class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    start_date: datetime
    end_date: Optional[datetime] = None
    status: str = "active"  # active, completed, cancelled
    assigned_volunteers: List[str] = []
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProjectCreate(BaseModel):
    name: str
    description: str
    start_date: datetime
    end_date: Optional[datetime] = None

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[str] = None
    assigned_volunteers: Optional[List[str]] = None

class HourLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    volunteer_id: str
    project_id: str
    hours: float
    date: datetime
    description: str
    status: str = "pending"  # pending, approved, rejected
    approved_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class HourLogCreate(BaseModel):
    project_id: str
    hours: float
    date: datetime
    description: str

class HourLogApproval(BaseModel):
    status: str  # approved or rejected

class Communication(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str  # announcement, update, thankyou
    subject: str
    message: str
    recipients: List[str] = []  # list of volunteer IDs, empty means all
    sent_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CommunicationCreate(BaseModel):
    type: str
    subject: str
    message: str
    recipients: List[str] = []

class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

# Helper functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

def send_email_mock(to_email: str, subject: str, body: str):
    """Mock email service - logs to console"""
    logger.info(f"\n{'='*50}\nEMAIL SENT\nTo: {to_email}\nSubject: {subject}\nBody: {body}\n{'='*50}\n")

# Auth Routes
@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        email=user_data.email,
        password=get_password_hash(user_data.password),
        role=user_data.role
    )
    
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.users.insert_one(doc)
    
    # If volunteer, create profile
    if user.role == "volunteer":
        profile = VolunteerProfile(
            user_id=user.id,
            full_name="",
            email=user.email
        )
        profile_doc = profile.model_dump()
        profile_doc['created_at'] = profile_doc['created_at'].isoformat()
        await db.volunteer_profiles.insert_one(profile_doc)
    
    # Create token
    access_token = create_access_token(data={"sub": user.id, "email": user.email, "role": user.role})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "role": user.role}
    }

@api_router.post("/auth/login", response_model=Token)
async def login(login_data: UserLogin):
    user = await db.users.find_one({"email": login_data.email}, {"_id": 0})
    if not user or not verify_password(login_data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": user["id"], "email": user["email"], "role": user["role"]})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {"id": user["id"], "email": user["email"], "role": user["role"]}
    }

@api_router.post("/auth/forgot-password")
async def forgot_password(data: ForgotPassword):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user:
        # Don't reveal if email exists
        return {"message": "If email exists, password reset link has been sent"}
    
    # Generate reset token
    reset_token = create_access_token(data={"sub": user["id"], "type": "reset"})
    reset_link = f"http://localhost:3000/reset-password?token={reset_token}"
    
    # Send email (mock)
    send_email_mock(
        to_email=data.email,
        subject="Password Reset Request",
        body=f"Click here to reset your password: {reset_link}"
    )
    
    return {"message": "If email exists, password reset link has been sent"}

# Volunteer Profile Routes
@api_router.get("/volunteers", response_model=List[VolunteerProfile])
async def get_volunteers(current_user: dict = Depends(get_current_user)):
    profiles = await db.volunteer_profiles.find({}, {"_id": 0}).to_list(1000)
    return profiles

@api_router.get("/volunteers/me", response_model=VolunteerProfile)
async def get_my_profile(current_user: dict = Depends(get_current_user)):
    profile = await db.volunteer_profiles.find_one({"user_id": current_user["id"]}, {"_id": 0})
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@api_router.put("/volunteers/me", response_model=VolunteerProfile)
async def update_my_profile(profile_data: VolunteerProfileUpdate, current_user: dict = Depends(get_current_user)):
    update_data = {k: v for k, v in profile_data.model_dump().items() if v is not None}
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    
    result = await db.volunteer_profiles.find_one_and_update(
        {"user_id": current_user["id"]},
        {"$set": update_data},
        return_document=True
    )
    
    if not result:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    result.pop("_id", None)
    return result

@api_router.get("/volunteers/{volunteer_id}", response_model=VolunteerProfile)
async def get_volunteer(volunteer_id: str, current_user: dict = Depends(get_current_user)):
    profile = await db.volunteer_profiles.find_one({"id": volunteer_id}, {"_id": 0})
    if not profile:
        raise HTTPException(status_code=404, detail="Volunteer not found")
    return profile

# Project Routes
@api_router.post("/projects", response_model=Project)
async def create_project(project_data: ProjectCreate, current_user: dict = Depends(get_admin_user)):
    project = Project(**project_data.model_dump(), created_by=current_user["id"])
    
    doc = project.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['start_date'] = doc['start_date'].isoformat()
    if doc['end_date']:
        doc['end_date'] = doc['end_date'].isoformat()
    
    await db.projects.insert_one(doc)
    return project

@api_router.get("/projects", response_model=List[Project])
async def get_projects(current_user: dict = Depends(get_current_user)):
    projects = await db.projects.find({}, {"_id": 0}).to_list(1000)
    return projects

@api_router.get("/projects/{project_id}", response_model=Project)
async def get_project(project_id: str, current_user: dict = Depends(get_current_user)):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@api_router.put("/projects/{project_id}", response_model=Project)
async def update_project(project_id: str, project_data: ProjectUpdate, current_user: dict = Depends(get_admin_user)):
    update_data = {k: v for k, v in project_data.model_dump().items() if v is not None}
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    
    # Convert datetime objects to ISO strings
    for key in ['start_date', 'end_date']:
        if key in update_data and isinstance(update_data[key], datetime):
            update_data[key] = update_data[key].isoformat()
    
    result = await db.projects.find_one_and_update(
        {"id": project_id},
        {"$set": update_data},
        return_document=True
    )
    
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    
    result.pop("_id", None)
    return result

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, current_user: dict = Depends(get_admin_user)):
    result = await db.projects.delete_one({"id": project_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"message": "Project deleted"}

@api_router.post("/projects/{project_id}/assign/{volunteer_id}")
async def assign_volunteer(project_id: str, volunteer_id: str, current_user: dict = Depends(get_admin_user)):
    # Check if project exists
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check if volunteer exists
    volunteer = await db.volunteer_profiles.find_one({"id": volunteer_id}, {"_id": 0})
    if not volunteer:
        raise HTTPException(status_code=404, detail="Volunteer not found")
    
    # Add to assigned volunteers if not already assigned
    if volunteer_id not in project.get("assigned_volunteers", []):
        await db.projects.update_one(
            {"id": project_id},
            {"$push": {"assigned_volunteers": volunteer_id}}
        )
        
        # Update volunteer's past projects
        if project_id not in volunteer.get("past_projects", []):
            await db.volunteer_profiles.update_one(
                {"id": volunteer_id},
                {"$push": {"past_projects": project_id}}
            )
    
    return {"message": "Volunteer assigned to project"}

@api_router.delete("/projects/{project_id}/assign/{volunteer_id}")
async def unassign_volunteer(project_id: str, volunteer_id: str, current_user: dict = Depends(get_admin_user)):
    result = await db.projects.update_one(
        {"id": project_id},
        {"$pull": {"assigned_volunteers": volunteer_id}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    
    return {"message": "Volunteer unassigned from project"}

# Hour Logs Routes
@api_router.post("/hours", response_model=HourLog)
async def log_hours(hour_data: HourLogCreate, current_user: dict = Depends(get_current_user)):
    # Get volunteer profile
    profile = await db.volunteer_profiles.find_one({"user_id": current_user["id"]}, {"_id": 0})
    if not profile:
        raise HTTPException(status_code=404, detail="Volunteer profile not found")
    
    hour_log = HourLog(**hour_data.model_dump(), volunteer_id=profile["id"])
    
    doc = hour_log.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['date'] = doc['date'].isoformat()
    
    await db.hour_logs.insert_one(doc)
    return hour_log

@api_router.get("/hours", response_model=List[HourLog])
async def get_hours(current_user: dict = Depends(get_current_user)):
    if current_user["role"] == "admin":
        hours = await db.hour_logs.find({}, {"_id": 0}).to_list(1000)
    else:
        # Get volunteer profile
        profile = await db.volunteer_profiles.find_one({"user_id": current_user["id"]}, {"_id": 0})
        if profile:
            hours = await db.hour_logs.find({"volunteer_id": profile["id"]}, {"_id": 0}).to_list(1000)
        else:
            hours = []
    return hours

@api_router.put("/hours/{hour_id}/approve", response_model=HourLog)
async def approve_hour_log(hour_id: str, approval: HourLogApproval, current_user: dict = Depends(get_admin_user)):
    if approval.status not in ["approved", "rejected"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    result = await db.hour_logs.find_one_and_update(
        {"id": hour_id},
        {"$set": {"status": approval.status, "approved_by": current_user["id"]}},
        return_document=True
    )
    
    if not result:
        raise HTTPException(status_code=404, detail="Hour log not found")
    
    result.pop("_id", None)
    return result

# Communication Routes
@api_router.post("/communications", response_model=Communication)
async def send_communication(comm_data: CommunicationCreate, current_user: dict = Depends(get_admin_user)):
    communication = Communication(**comm_data.model_dump(), sent_by=current_user["id"])
    
    doc = communication.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.communications.insert_one(doc)
    
    # Send emails (mock)
    if comm_data.recipients:
        # Send to specific volunteers
        for recipient_id in comm_data.recipients:
            profile = await db.volunteer_profiles.find_one({"id": recipient_id}, {"_id": 0})
            if profile:
                send_email_mock(profile["email"], comm_data.subject, comm_data.message)
    else:
        # Send to all volunteers
        profiles = await db.volunteer_profiles.find({}, {"_id": 0}).to_list(1000)
        for profile in profiles:
            send_email_mock(profile["email"], comm_data.subject, comm_data.message)
    
    return communication

@api_router.get("/communications", response_model=List[Communication])
async def get_communications(current_user: dict = Depends(get_current_user)):
    if current_user["role"] == "admin":
        comms = await db.communications.find({}, {"_id": 0}).to_list(1000)
    else:
        # Get volunteer profile
        profile = await db.volunteer_profiles.find_one({"user_id": current_user["id"]}, {"_id": 0})
        if profile:
            # Get communications for this volunteer or all volunteers
            comms = await db.communications.find({
                "$or": [
                    {"recipients": profile["id"]},
                    {"recipients": {"$size": 0}}
                ]
            }, {"_id": 0}).to_list(1000)
        else:
            comms = []
    return comms

# Reports Routes
@api_router.get("/reports/overview")
async def get_overview_report(current_user: dict = Depends(get_admin_user)):
    # Count volunteers
    total_volunteers = await db.volunteer_profiles.count_documents({})
    
    # Count projects
    total_projects = await db.projects.count_documents({})
    active_projects = await db.projects.count_documents({"status": "active"})
    
    # Total hours
    approved_hours = await db.hour_logs.find({"status": "approved"}, {"_id": 0}).to_list(10000)
    total_hours = sum(log.get("hours", 0) for log in approved_hours)
    
    # Pending approvals
    pending_hours = await db.hour_logs.count_documents({"status": "pending"})
    
    return {
        "total_volunteers": total_volunteers,
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_hours": total_hours,
        "pending_approvals": pending_hours
    }

@api_router.get("/reports/volunteer-engagement")
async def get_volunteer_engagement(current_user: dict = Depends(get_admin_user)):
    volunteers = await db.volunteer_profiles.find({}, {"_id": 0}).to_list(1000)
    engagement = []
    
    for volunteer in volunteers:
        # Get approved hours for this volunteer
        hours = await db.hour_logs.find({
            "volunteer_id": volunteer["id"],
            "status": "approved"
        }, {"_id": 0}).to_list(1000)
        
        total_hours = sum(log.get("hours", 0) for log in hours)
        project_count = len(volunteer.get("past_projects", []))
        
        engagement.append({
            "volunteer_id": volunteer["id"],
            "volunteer_name": volunteer.get("full_name", "Unnamed"),
            "total_hours": total_hours,
            "projects_count": project_count
        })
    
    return engagement

@api_router.get("/reports/project-success")
async def get_project_success(current_user: dict = Depends(get_admin_user)):
    projects = await db.projects.find({}, {"_id": 0}).to_list(1000)
    success_data = []
    
    for project in projects:
        # Get hours for this project
        hours = await db.hour_logs.find({
            "project_id": project["id"],
            "status": "approved"
        }, {"_id": 0}).to_list(1000)
        
        total_hours = sum(log.get("hours", 0) for log in hours)
        volunteer_count = len(project.get("assigned_volunteers", []))
        
        success_data.append({
            "project_id": project["id"],
            "project_name": project["name"],
            "status": project["status"],
            "total_hours": total_hours,
            "volunteers_assigned": volunteer_count
        })
    
    return success_data

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()