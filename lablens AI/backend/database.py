import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

supabase: Client = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_KEY")
)

def save_report_to_db(user_id, test_date, decoded_data):
    report_payload = {
        "user_id": user_id,
        "lab_name": decoded_data.get("lab_name", "Unknown Lab"),
        "test_date": test_date,
        "overall_summary_en": decoded_data.get("overall_summary_en", ""),
        "overall_summary_hi": decoded_data.get("overall_summary_hi", "")
    }
    report_res = supabase.table("reports").insert(report_payload).execute()
    report_id = report_res.data[0]["id"]

    biomarker_rows = []
    for item in decoded_data.get("biomarkers", []):
        if item.get("value") is None:
            continue
        biomarker_rows.append({
            "report_id": report_id,
            "user_id": user_id,
            "name": item["name"],
            "value": float(item["value"]),
            "unit": item.get("unit", ""),
            "min_ref": item.get("min_ref"),
            "max_ref": item.get("max_ref"),
            "status": item["status"],
            "explanation_en": item.get("explanation_en", ""),
            "explanation_hi": item.get("explanation_hi", ""),
            "test_date": test_date
        })

    if biomarker_rows:
        supabase.table("biomarkers").insert(biomarker_rows).execute()

    return report_id

def get_user_reports(user_id):
    res = (
        supabase.table("reports")
        .select("*")
        .eq("user_id", user_id)
        .order("test_date", desc=True)
        .execute()
    )
    return res.data

def get_report_by_id(report_id):
    report = supabase.table("reports").select("*").eq("id", report_id).single().execute()
    biomarkers = supabase.table("biomarkers").select("*").eq("report_id", report_id).execute()
    return {
        "report": report.data,
        "biomarkers": biomarkers.data
    }

def get_biomarker_trends(user_id, biomarker_name):
    res = (
        supabase.table("biomarkers")
        .select("test_date, value, unit, status")
        .eq("user_id", user_id)
        .ilike("name", f"%{biomarker_name}%")
        .order("test_date", desc=False)
        .execute()
    )
    return res.data

def delete_report_by_id(report_id):
    supabase.table("reports").delete().eq("id", report_id).execute()