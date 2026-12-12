import os
import json
import fitz
from google import genai
from google.genai import types
from dotenv import load_dotenv

load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

EXTRACTION_PROMPT = """
You are a medical blood report parser. Extract all biomarkers from the provided lab report.
Return ONLY valid JSON matching this exact schema:
{
  "lab_name": "string (name of diagnostic lab or 'Unknown Lab')",
  "overall_summary_en": "string (2 sentence simple English summary)",
  "overall_summary_hi": "string (2 sentence simple Hinglish summary)",
  "biomarkers": [
    {
      "name": "string (standardized test name e.g. Hemoglobin, Vitamin D3, Total Cholesterol, HbA1c)",
      "value": 11.2,
      "unit": "string (e.g. g/dL, ng/mL, mg/dL, %)",
      "min_ref": 13.0,
      "max_ref": 17.0,
      "explanation_en": "string (1-2 line simple English explanation without jargon)",
      "explanation_hi": "string (1-2 line simple Hinglish explanation without jargon)"
    }
  ]
}
If a reference range only has an upper limit (e.g. < 5.7), set min_ref to 0.0 and max_ref to 5.7.
If a reference range only has a lower limit (e.g. > 40), set min_ref to 40.0 and max_ref to null.
Ensure value, min_ref, and max_ref are pure numbers (float) or null.
"""

def calculate_status(value, min_ref, max_ref):
    if value is None:
        return "normal"
    if min_ref is not None and max_ref is not None:
        margin = (max_ref - min_ref) * 0.05
        if value < min_ref:
            return "borderline" if (min_ref - value) <= margin else "low"
        if value > max_ref:
            return "borderline" if (value - max_ref) <= margin else "high"
        return "normal"
    if max_ref is not None and value > max_ref:
        return "high"
    if min_ref is not None and value < min_ref:
        return "low"
    return "normal"

def extract_text_from_pdf(file_bytes):
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    text = "\n".join(page.get_text() for page in doc)
    doc.close()
    return text.strip()

def decode_blood_report(file_bytes, content_type):
    contents = [EXTRACTION_PROMPT]

    if content_type == "application/pdf":
        extracted_text = extract_text_from_pdf(file_bytes)
        if len(extracted_text) > 50:
            contents.append(f"Lab Report Text:\n{extracted_text}")
        else:
            contents.append(
                types.Part.from_bytes(data=file_bytes, mime_type="application/pdf")
            )
    else:
        contents.append(
            types.Part.from_bytes(data=file_bytes, mime_type=content_type)
        )

    # Updated to the active Gemini Flash-Lite model
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=contents,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0.1
        )
    )

    data = json.loads(response.text)

    for item in data.get("biomarkers", []):
        item["status"] = calculate_status(
            item.get("value"),
            item.get("min_ref"),
            item.get("max_ref")
        )

    return data