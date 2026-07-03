import base64
import hashlib
import os

from cryptography.fernet import Fernet, InvalidToken

# Encrypts the AI provider API key at rest. The encryption key is derived from
# an environment variable, deliberately kept OUTSIDE the SQLite file -- so a
# backup or copy of aureon.db alone does not expose a plaintext key.
_ENV_KEY = os.environ.get("AUREON_SECRET_KEY") or os.environ.get("WEALTHPATH_SECRET_KEY", "")


def _fernet():
    # Fernet needs a 32-byte urlsafe-base64 key; derive one deterministically
    # from whatever secret is configured so operators only manage one secret.
    material = hashlib.sha256((_ENV_KEY or "aureon-dev-key").encode("utf-8")).digest()
    key = base64.urlsafe_b64encode(material)
    return Fernet(key)


def encrypt_value(value: str) -> str:
    if not value:
        return ""
    return _fernet().encrypt(value.encode("utf-8")).decode("utf-8")


def decrypt_value(token: str) -> str:
    if not token:
        return ""
    try:
        return _fernet().decrypt(token.encode("utf-8")).decode("utf-8")
    except InvalidToken:
        return ""
