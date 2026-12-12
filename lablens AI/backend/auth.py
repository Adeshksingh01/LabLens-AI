import os
import re
from supabase import create_client
from fastapi import Header, HTTPException
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")


def _get_auth_client():
    # Isolated client so auth calls never disturb the global DB client
    return create_client(SUPABASE_URL, SUPABASE_KEY)


def _normalize_identifier(identifier: str):
    # Accept either an email address or a 10-digit Indian mobile number
    raw = identifier.strip()

    if "@" in raw:
        return raw.lower(), raw.lower()

    digits = re.sub(r"\D", "", raw)
    if len(digits) == 10:
        phone = f"+91{digits}"
    elif len(digits) == 12 and digits.startswith("91"):
        phone = f"+{digits}"
    else:
        raise ValueError("Please enter a valid email address or 10-digit mobile number.")

    internal_email = f"{phone.lstrip('+')}@phone.lablens.com"
    return internal_email, phone


def _user_exists(client, auth_email: str) -> bool:
    # Check Supabase Auth users list to distinguish unregistered user vs wrong password
    try:
        users_res = client.auth.admin.list_users()
        users = getattr(users_res, "users", users_res) or []
        return any((getattr(u, "email", "") or "").lower() == auth_email.lower() for u in users)
    except Exception:
        return False


def signup_user(full_name: str, identifier: str, password: str):
    auth_email, contact = _normalize_identifier(identifier)
    client = _get_auth_client()

    if _user_exists(client, auth_email):
        raise ValueError("Account already exists. Please switch to Login.")

    res = client.auth.sign_up({
        "email": auth_email,
        "password": password,
        "options": {"data": {"full_name": full_name, "contact": contact}}
    })

    if not res.user:
        raise ValueError("Signup failed. Please check your details.")

    if not res.session:
        raise ValueError("Account created! Make sure 'Confirm email' is OFF in Supabase Auth settings.")

    return {
        "access_token": res.session.access_token,
        "user": {
            "id": res.user.id,
            "contact": contact,
            "full_name": full_name
        }
    }


def login_user(identifier: str, password: str):
    auth_email, contact = _normalize_identifier(identifier)
    client = _get_auth_client()

    try:
        res = client.auth.sign_in_with_password({
            "email": auth_email,
            "password": password
        })
    except Exception:
        if not _user_exists(client, auth_email):
            raise ValueError("User not valid. Account not found — please create an account first.")
        raise ValueError("Incorrect password. Please check your password and try again.")

    if not res.user or not res.session:
        raise ValueError("Incorrect password. Please try again.")

    metadata = res.user.user_metadata or {}
    full_name = metadata.get("full_name") or contact
    saved_contact = metadata.get("contact") or contact

    return {
        "access_token": res.session.access_token,
        "user": {
            "id": res.user.id,
            "contact": saved_contact,
            "full_name": full_name
        }
    }


def get_current_user(authorization: str = Header(None)):
    # Verify Bearer JWT token from Authorization header
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated. Please log in.")

    token = authorization.split(" ", 1)[1].strip()
    try:
        client = _get_auth_client()
        res = client.auth.get_user(token)
        if not res or not res.user:
            raise HTTPException(status_code=401, detail="Invalid or expired session.")
        return res.user.id
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired session. Please log in again.")