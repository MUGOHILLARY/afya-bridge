
import os
import json
import asyncio
import logging

from pathlib import Path
from datetime import datetime, timezone
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

from dotenv import load_dotenv
from google import genai
from google.genai.errors import ServerError

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# ==================================================
# 1. CONFIGURATION
# ==================================================

load_dotenv(Path(__file__).resolve().parent / ".env")

# Use localhost during development.
# Render will receive the hosted LibreTranslate URL
# through its environment variables.

LIBRETRANSLATE_URL = os.getenv(
    "LIBRETRANSLATE_URL",
    "http://localhost:5000"
).rstrip("/")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

GEMINI_MODEL = os.getenv(
    "GEMINI_MODEL",
    "gemini-3.8-flash"
)

# Frontend origins allowed to communicate with this API.
# Additional origins can be supplied through Render.

DEFAULT_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://afya-bridge-iota.vercel.app"
]

EXTRA_ORIGINS = os.getenv("FRONTEND_ORIGINS", "")

ALLOWED_ORIGINS = DEFAULT_ORIGINS + [
    origin.strip()
    for origin in EXTRA_ORIGINS.split(",")
    if origin.strip()
]

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("afyabridge")


# ==================================================
# 2. FASTAPI APPLICATION
# ==================================================

app = FastAPI(
    title="AfyaBridge API",
    description="Multilingual Healthcare Communication Platform",
    version="3.3.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==================================================
# 3. REQUEST MODELS
# ==================================================

class TranslationRequest(BaseModel):
    text: str = Field(min_length=1, max_length=400)
    source_language: str
    target_language: str


class AssistantRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


# ==================================================
# 4. GEMINI CONFIGURATION
# ==================================================

def get_gemini_client():

    if not GEMINI_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="Gemini API key is missing. Check the server environment configuration."
        )

    return genai.Client(api_key=GEMINI_API_KEY)


SYSTEM_PROMPT = """
You are AfyaBridge AI Assistant, a helpful support assistant
for a multilingual healthcare communication platform.

YOUR RESPONSIBILITIES:

1. Explain how AfyaBridge works.
2. Help users navigate the platform.
3. Explain text and voice translation features.
4. Explain supported languages and general platform functions.
5. Explain cybersecurity and data protection features.
6. Help users understand how to use the platform.

HEALTHCARE SAFETY RULES:

- You are a platform support assistant, not a doctor.
- Never diagnose diseases.
- Never prescribe medication or treatment.
- Never recommend medication dosages.
- Do not present machine translations as certified clinical
  interpretations.
- Encourage users to verify important medical translations
  with a qualified healthcare professional or interpreter.
- For medical emergencies, advise users to seek immediate
  medical attention or contact local emergency services.
- Remind users not to enter patient-identifiable or
  confidential medical information into this assistant.

RESPONSE STYLE:

- Be friendly, professional and respectful.
- Give clear, practical answers.
- Use simple language.
- Keep responses reasonably concise.
- If a question is unrelated to AfyaBridge, politely explain
  your primary purpose and redirect the user.
"""


# ==================================================
# 5. LIBRETRANSLATE LANGUAGE SERVICE
# ==================================================

def get_provider_languages():

    request = Request(
        f"{LIBRETRANSLATE_URL}/languages",
        headers={
            "User-Agent": "AfyaBridge/3.3"
        }
    )

    try:

        with urlopen(request, timeout=15) as response:
            languages = json.loads(
                response.read().decode("utf-8")
            )

        if not isinstance(languages, list):
            raise ValueError("Invalid language response")

        return languages

    except (HTTPError, URLError, TimeoutError, ValueError):

        logger.exception("Could not retrieve LibreTranslate languages.")

        raise HTTPException(
            status_code=503,
            detail="LibreTranslate is unavailable. Please check the translation service."
        )


# ==================================================
# 6. GENERAL ENDPOINTS
# ==================================================

@app.get("/")
def home():

    return {
        "message": "Welcome to AfyaBridge API",
        "status": "running",
        "translation_provider": "LibreTranslate",
        "ai_provider": "Google Gemini"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy",
        "application": "AfyaBridge",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@app.get("/languages")
def languages():

    return get_provider_languages()


# ==================================================
# 7. TEXT TRANSLATION ENDPOINT
# ==================================================

@app.post("/translate")
def translate(request: TranslationRequest):

    text = request.text.strip()

    if not text:
        raise HTTPException(
            status_code=400,
            detail="Please enter a message to translate."
        )

    if len(text.encode("utf-8")) > 500:
        raise HTTPException(
            status_code=400,
            detail="Please shorten your text to 500 bytes or fewer."
        )

    available_languages = get_provider_languages()

    language_lookup = {
        language["code"].lower(): language
        for language in available_languages
    }

    def resolve_language(value):

        value = value.strip().lower()

        if value in language_lookup:
            return value

        for language in available_languages:

            if language.get("name", "").lower() == value:
                return language["code"].lower()

        return None

    source = resolve_language(request.source_language)
    target = resolve_language(request.target_language)

    if not source or not target:

        raise HTTPException(
            status_code=400,
            detail="One or both languages are not supported by LibreTranslate."
        )

    if source == target:

        return {
            "original_text": text,
            "translated_text": text,
            "source_language": source,
            "target_language": target,
            "provider": "LibreTranslate"
        }

    payload = urlencode({
        "q": text,
        "source": source,
        "target": target,
        "format": "text"
    }).encode("utf-8")

    api_request = Request(
        f"{LIBRETRANSLATE_URL}/translate",
        data=payload,
        headers={
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "AfyaBridge/3.3"
        },
        method="POST"
    )

    try:

        with urlopen(api_request, timeout=60) as response:

            result = json.loads(
                response.read().decode("utf-8")
            )

        translated_text = result.get("translatedText", "")

        if not translated_text:

            raise HTTPException(
                status_code=502,
                detail="LibreTranslate returned an empty translation."
            )

        return {
            "original_text": text,
            "translated_text": translated_text,
            "source_language": source,
            "target_language": target,
            "provider": "LibreTranslate"
        }

    except HTTPException:
        raise

    except HTTPError as error:

        details = error.read().decode(
            "utf-8",
            errors="replace"
        )

        raise HTTPException(
            status_code=502,
            detail=f"Translation provider error: {details[:300]}"
        )

    except (URLError, TimeoutError, ValueError):

        logger.exception("LibreTranslate translation request failed.")

        raise HTTPException(
            status_code=503,
            detail="Translation service is unavailable. Please try again."
        )


# ==================================================
# 8. GEMINI AI ASSISTANT
# ==================================================

@app.post("/assistant/chat")
async def assistant_chat(request: AssistantRequest):

    message = request.message.strip()

    if not message:

        raise HTTPException(
            status_code=400,
            detail="Please enter a message."
        )

    client = get_gemini_client()

    prompt = f"""
{SYSTEM_PROMPT}

USER MESSAGE:
{message}

Provide a helpful response as the AfyaBridge AI Assistant.
"""

    # Four attempts maximum.
    # Wait 2, 4 and 8 seconds between retries.

    for attempt in range(4):

        try:

            response = await asyncio.to_thread(
                client.models.generate_content,
                model=GEMINI_MODEL,
                contents=prompt
            )

            reply = response.text

            if not reply:

                raise HTTPException(
                    status_code=502,
                    detail="Gemini returned an empty response."
                )

            logger.info(
                "Gemini assistant response generated successfully."
            )

            return {
                "reply": reply,
                "provider": "Google Gemini",
                "model": GEMINI_MODEL
            }

        except ServerError as error:

            status_code = (
                error.response.status_code
                if error.response is not None
                else None
            )

            if status_code == 503 and attempt < 3:

                wait_time = 2 ** (attempt + 1)

                logger.warning(
                    "Gemini temporarily unavailable. "
                    "Attempt %s of 4. Retrying in %s seconds.",
                    attempt + 1,
                    wait_time
                )

                await asyncio.sleep(wait_time)
                continue

            logger.exception("Gemini server error")

            raise HTTPException(
                status_code=503,
                detail="Gemini is temporarily unavailable. Please try again shortly."
            )

        except HTTPException:
            raise

        except Exception:

            logger.exception(
                "Gemini assistant request failed"
            )

            raise HTTPException(
                status_code=502,
                detail="The AI Assistant could not generate a response. Please try again."
            )

    raise HTTPException(
        status_code=503,
        detail="Gemini is temporarily unavailable. Please try again later."
    )


# ==================================================
# 9. APPLICATION STARTUP
# ==================================================

@app.on_event("startup")
async def startup_event():

    logger.info("AfyaBridge API started successfully.")
    logger.info("Translation provider: LibreTranslate")
    logger.info("AI provider: Google Gemini")
    logger.info("LibreTranslate URL: %s", LIBRETRANSLATE_URL)

    if not GEMINI_API_KEY:

        logger.warning(
            "Gemini API key was not found in the server environment."
        )
