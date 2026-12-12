Lablens AI live URL: https://lablens-ai.onrender.com/
# 🩺 LabLens AI — Medical Blood Report Decoder

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Gemini_AI-4285F4?style=for-the-badge&logo=google&logoColor=white)
![Render](https://img.shields.io/badge/Deployed_on-Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)

**LabLens AI** is a full-stack AI-powered web application that decodes complex medical blood reports (PDFs & images) into clear, color-coded visual dashboards with **bilingual explanations (English & Hinglish)** and multi-report health trend tracking.

---

## 🌐 Live Demo

* **Live Web App:** [Open LabLens AI](https://lablens-ai.onrender.com/)
* **Backend API Status:** [https://lablens-ai-backend-w05g.onrender.com](https://lablens-ai-backend-w05g.onrender.com)

> **Note:** Hosted on Render's free tier—the first request after 15 minutes of inactivity may take 30–50 seconds while the backend wakes up.

---

## ✨ Key Features

* **AI Blood Report Parsing:** Upload lab reports in **PDF, JPG, PNG, or WEBP** format. Extracts lab details, test values, units, and reference ranges automatically using **PyMuPDF** and **Google Gemini API**.
* **Color-Coded Biomarker Breakdown:** Categorizes every biomarker into **Normal**, **Borderline**, **Low**, or **High** with visual range indicator bars and summary KPI cards.
* **English / Hinglish Toggle:** Switch instantly between clinical **English** and easy-to-understand **Hinglish** explanations for every test parameter.
* **6-Month Health Trends:** Interactive **Chart.js** line graphs track how individual biomarkers change across multiple uploaded reports over time.
* **Secure Authentication (Email & Mobile):** Powered by **Supabase Auth** with JWT Bearer token protection. Supports both email addresses and 10-digit Indian mobile numbers, along with clear validation for unregistered accounts vs. incorrect passwords.
* **Persistent Report History:** Every user's decoded reports and biomarkers are securely stored in **Supabase PostgreSQL** and can be reloaded anytime.

---

## 🛠️ Tech Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | HTML5, Tailwind CSS, Vanilla JavaScript, Chart.js, Lucide Icons |
| **Backend** | Python, FastAPI, Uvicorn, Pydantic, PyMuPDF (`fitz`) |
| **AI / LLM** | Google GenAI SDK (`gemini-3.5-flash-lite`) |
| **Database & Auth** | Supabase (PostgreSQL + Supabase Auth with JWT) |
| **Deployment** | Render (Web Service for Backend + Static Site for Frontend) |

---

## 📂 Project Structure

```text
LabLens-AI/
├── lablens AI/
│   ├── .gitignore
│   ├── backend/
│   │   ├── main.py            # FastAPI routes & CORS setup
│   │   ├── auth.py            # Supabase Auth, JWT verification & phone/email mapping
│   │   ├── ai_decoder.py      # PDF/Image extraction & Gemini structured JSON parsing
│   │   ├── database.py        # Supabase PostgreSQL CRUD & trend queries
│   │   └── requirements.txt   # Python dependencies
│   └── frontend/
│       ├── index.html         # Auth screen & responsive dashboard UI
│       └── js/
│           └── app.js         # API integration, Chart.js trends & state management
└── README.md
```

---

## 🔌 API Endpoints

| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/` | No | Backend health check |
| `POST` | `/api/auth/signup` | No | Register a new user (Email or 10-digit mobile) |
| `POST` | `/api/auth/login` | No | Authenticate user and return JWT access token |
| `POST` | `/api/analyze-report` | Yes | Upload & decode blood report PDF/image, save to DB |
| `GET` | `/api/reports` | Yes | Fetch logged-in user's saved report history |
| `GET` | `/api/report/{report_id}` | Yes | Retrieve full biomarker breakdown for a specific report |
| `GET` | `/api/trends/{biomarker_name}` | Yes | Fetch historical trend data for a specific biomarker |
| `DELETE` | `/api/report/{report_id}` | Yes | Delete a saved report |

---

## ⚠️ Medical Disclaimer

LabLens AI is built for **educational and informational purposes only**. It does not provide medical advice, diagnosis, or treatment. Always consult a qualified healthcare professional before making any medical, dietary, or medication decisions.

---

## 👨‍💻 Author

**Adesh Kumar Singh**  
* GitHub: [@Adeshksingh01](https://github.com/Adeshksingh01)
