from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from ai_decoder import decode_blood_report
from auth import signup_user, login_user, get_current_user
from database import (
    save_report_to_db,
    get_user_reports,
    get_report_by_id,
    get_biomarker_trends,
    delete_report_by_id
)

app = FastAPI(title="LabLens AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SignupRequest(BaseModel):
    full_name: str
    identifier: str
    password: str


class LoginRequest(BaseModel):
    identifier: str
    password: str


@app.get("/")
def health_check():
    return {"status": "LabLens AI API is running"}


@app.post("/api/auth/signup")
def api_signup(payload: SignupRequest):
    if len(payload.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
    try:
        return signup_user(payload.full_name.strip(), payload.identifier.strip(), payload.password)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/auth/login")
def api_login(payload: LoginRequest):
    try:
        return login_user(payload.identifier.strip(), payload.password)
    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))


@app.post("/api/analyze-report")
async def analyze_report(
    file: UploadFile = File(...),
    test_date: str = Form(...),
    user_id: str = Depends(get_current_user)
):
    allowed_types = ["application/pdf", "image/jpeg", "image/png", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Only PDF, JPG, PNG, or WEBP files are supported.")

    try:
        file_bytes = await file.read()
        decoded_data = decode_blood_report(file_bytes, file.content_type)
        report_id = save_report_to_db(user_id, test_date, decoded_data)

        biomarkers = decoded_data.get("biomarkers", [])
        kpis = {
            "total": len(biomarkers),
            "normal": sum(1 for b in biomarkers if b["status"] == "normal"),
            "borderline": sum(1 for b in biomarkers if b["status"] == "borderline"),
            "attention": sum(1 for b in biomarkers if b["status"] in ["low", "high"])
        }

        return {
            "report_id": report_id,
            "lab_name": decoded_data.get("lab_name"),
            "test_date": test_date,
            "overall_summary_en": decoded_data.get("overall_summary_en"),
            "overall_summary_hi": decoded_data.get("overall_summary_hi"),
            "kpis": kpis,
            "biomarkers": biomarkers
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/reports")
def list_reports(user_id: str = Depends(get_current_user)):
    return {"reports": get_user_reports(user_id)}


@app.get("/api/report/{report_id}")
def fetch_report(report_id: str, user_id: str = Depends(get_current_user)):
    data = get_report_by_id(report_id)
    if data["report"] and data["report"]["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Access denied.")
    return data


@app.get("/api/trends/{biomarker_name}")
def fetch_trends(biomarker_name: str, user_id: str = Depends(get_current_user)):
    return {"trends": get_biomarker_trends(user_id, biomarker_name)}


@app.delete("/api/report/{report_id}")
def remove_report(report_id: str, user_id: str = Depends(get_current_user)):
    data = get_report_by_id(report_id)
    if data["report"] and data["report"]["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Access denied.")
    delete_report_by_id(report_id)
    return {"deleted": True}