from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import bcrypt
import base64
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# ===== MODELS =====
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserAuth(BaseModel):
    user: User
    token: str

class Medicine(BaseModel):
    name: str
    dosage: str
    frequency: str

class PrescriptionAnalysis(BaseModel):
    disease: str
    symptoms: List[str]
    medicines: List[Medicine]
    dos: List[str]
    donts: List[str]
    diet_recommendations: List[str]
    causes: str
    precautions: List[str]
    additional_suggestions: str

class Prescription(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    image_base64: str
    analysis: PrescriptionAnalysis
    upload_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PrescriptionCreate(BaseModel):
    user_id: str
    image_base64: str

class Complaint(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    prescription_id: Optional[str] = None
    description: str
    reaction_type: str
    severity: str
    date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: str = "pending"

class ComplaintCreate(BaseModel):
    user_id: str
    prescription_id: Optional[str] = None
    description: str
    reaction_type: str
    severity: str

# ===== HELPER FUNCTIONS =====
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

async def analyze_prescription_with_ai(image_base64: str) -> PrescriptionAnalysis:
    """Use GPT-5.2 Vision to analyze prescription image"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"prescription_{uuid.uuid4()}",
            system_message="""You are a medical prescription analyzer. Analyze the prescription image and extract detailed information.
            Provide a comprehensive analysis in JSON format with the following structure:
            {
                "disease": "Primary condition/disease name",
                "symptoms": ["symptom1", "symptom2"],
                "medicines": [{"name": "medicine name", "dosage": "dosage amount", "frequency": "frequency of intake"}],
                "dos": ["what to do 1", "what to do 2"],
                "donts": ["what not to do 1", "what not to do 2"],
                "diet_recommendations": ["food to eat 1", "food to avoid 1"],
                "causes": "Why this problem happens",
                "precautions": ["precaution 1", "precaution 2"],
                "additional_suggestions": "Any additional medical suggestions or advice"
            }
            Be detailed, accurate, and patient-friendly in your explanations."""
        ).with_model("openai", "gpt-5.2")

        image_content = ImageContent(image_base64=image_base64)
        
        user_message = UserMessage(
            text="Analyze this prescription image and provide detailed medical information in the specified JSON format. Be thorough and patient-friendly.",
            file_contents=[image_content]
        )
        
        response = await chat.send_message(user_message)
        
        import json
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        response_text = response_text.strip()
        
        analysis_dict = json.loads(response_text)
        return PrescriptionAnalysis(**analysis_dict)
        
    except Exception as e:
        logging.error(f"AI Analysis error: {str(e)}")
        return PrescriptionAnalysis(
            disease="Unable to analyze",
            symptoms=["Please consult with a doctor"],
            medicines=[Medicine(name="Analysis failed", dosage="N/A", frequency="N/A")],
            dos=["Consult a healthcare professional"],
            donts=["Do not self-medicate"],
            diet_recommendations=["Maintain a balanced diet"],
            causes="Unable to determine from image",
            precautions=["Seek medical attention"],
            additional_suggestions="Please upload a clearer image or consult your doctor directly."
        )

# ===== AUTH ENDPOINTS =====
@api_router.post("/auth/register", response_model=UserAuth)
async def register(user_data: UserRegister):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_obj = User(email=user_data.email, name=user_data.name)
    doc = user_obj.model_dump()
    doc['password_hash'] = hash_password(user_data.password)
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    
    return UserAuth(user=user_obj, token=user_obj.id)

@api_router.post("/auth/login", response_model=UserAuth)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user_doc['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at']) if isinstance(user_doc['created_at'], str) else user_doc['created_at']
    user_obj = User(**{k: v for k, v in user_doc.items() if k != 'password_hash'})
    
    return UserAuth(user=user_obj, token=user_obj.id)

# ===== PRESCRIPTION ENDPOINTS =====
@api_router.post("/prescriptions/upload", response_model=Prescription)
async def upload_prescription(user_id: str = Form(...), image_base64: str = Form(...)):
    try:
        analysis = await analyze_prescription_with_ai(image_base64)
        
        prescription_obj = Prescription(
            user_id=user_id,
            image_base64=image_base64,
            analysis=analysis
        )
        
        doc = prescription_obj.model_dump()
        doc['upload_date'] = doc['upload_date'].isoformat()
        doc['analysis'] = doc['analysis']
        
        await db.prescriptions.insert_one(doc)
        
        return prescription_obj
        
    except Exception as e:
        logging.error(f"Upload error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process prescription: {str(e)}")

@api_router.get("/prescriptions/user/{user_id}", response_model=List[Prescription])
async def get_user_prescriptions(user_id: str):
    prescriptions = await db.prescriptions.find({"user_id": user_id}, {"_id": 0}).sort("upload_date", -1).to_list(100)
    
    for p in prescriptions:
        if isinstance(p['upload_date'], str):
            p['upload_date'] = datetime.fromisoformat(p['upload_date'])
    
    return prescriptions

@api_router.get("/prescriptions/{prescription_id}", response_model=Prescription)
async def get_prescription(prescription_id: str):
    prescription = await db.prescriptions.find_one({"id": prescription_id}, {"_id": 0})
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")
    
    if isinstance(prescription['upload_date'], str):
        prescription['upload_date'] = datetime.fromisoformat(prescription['upload_date'])
    
    return prescription

# ===== COMPLAINT ENDPOINTS =====
@api_router.post("/complaints", response_model=Complaint)
async def create_complaint(complaint_data: ComplaintCreate):
    complaint_obj = Complaint(**complaint_data.model_dump())
    
    doc = complaint_obj.model_dump()
    doc['date'] = doc['date'].isoformat()
    
    await db.complaints.insert_one(doc)
    
    return complaint_obj

@api_router.get("/complaints/user/{user_id}", response_model=List[Complaint])
async def get_user_complaints(user_id: str):
    complaints = await db.complaints.find({"user_id": user_id}, {"_id": 0}).sort("date", -1).to_list(100)
    
    for c in complaints:
        if isinstance(c['date'], str):
            c['date'] = datetime.fromisoformat(c['date'])
    
    return complaints

@api_router.get("/complaints/{complaint_id}", response_model=Complaint)
async def get_complaint(complaint_id: str):
    complaint = await db.complaints.find_one({"id": complaint_id}, {"_id": 0})
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
    
    if isinstance(complaint['date'], str):
        complaint['date'] = datetime.fromisoformat(complaint['date'])
    
    return complaint

@api_router.get("/")
async def root():
    return {"message": "PrescriptionAI API"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
