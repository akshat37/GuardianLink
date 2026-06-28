import re
import uuid

INDIAN_PHONE_RE = re.compile(r"^\+91[6-9]\d{9}$")


def normalize_phone(phone: str) -> str:
    """Normalize an Indian phone number to +91XXXXXXXXXX format."""
    phone = phone.strip()
    if not phone.startswith("+"):
        phone = "+91" + phone.lstrip("0")
    return phone


def is_valid_indian_phone(phone: str) -> bool:
    return bool(INDIAN_PHONE_RE.match(phone))


def is_valid_uuid(value: str) -> bool:
    try:
        uuid.UUID(str(value))
        return True
    except ValueError:
        return False
