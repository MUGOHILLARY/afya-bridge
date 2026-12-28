
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError
import json

app = FastAPI(
    title="AfyaBridge API",
    description="Multilingual Healthcare Communication Platform",
    version="1.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

LANGUAGES = {
    "English": "en",
    "Kiswahili": "sw",
    "French": "fr"
}


class TranslationRequest(BaseModel):
    text: str = Field(min_length=1, max_length=400)
    source_language: str
    target_language: str


@app.get("/")
def home():
    return {
        "message": "Welcome to AfyaBridge API",
        "status": "running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "application": "AfyaBridge",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@app.post("/translate")
def translate(request: TranslationRequest):
    text = request.text.strip()

    if not text:
        raise HTTPException(
            status_code=400,
            detail="Please enter text to translate."
        )

    if len(text.encode("utf-8")) > 500:
        raise HTTPException(
            status_code=400,
            detail="Please shorten your text to 500 bytes or fewer."
        )

    source = LANGUAGES.get(request.source_language)
    target = LANGUAGES.get(request.target_language)

    if not source or not target:
        raise HTTPException(
            status_code=400,
            detail="One or both selected languages are unsupported."
        )

    if source == target:
        return {
            "original_text": text,
            "translated_text": text,
            "source_language": request.source_language,
            "target_language": request.target_language,
            "provider": "AfyaBridge"
        }

    params = urlencode({
        "q": text,
        "langpair": f"{source}|{target}",
        "mt": "1"
    })

    url = f"https://api.mymemory.translated.net/get?{params}"

    api_request = Request(
        url,
        headers={"User-Agent": "AfyaBridge/1.0"}
    )

    try:
        with urlopen(api_request, timeout=20) as response:
            result = json.loads(response.read().decode("utf-8"))

        if result.get("responseStatus") != 200:
            raise HTTPException(
                status_code=502,
                detail=result.get(
                    "responseDetails",
                    "The translation provider could not translate this text."
                )
            )

        translated_text = result.get(
            "responseData", {}
        ).get("translatedText", "")

        if not translated_text:
            raise HTTPException(
                status_code=502,
                detail="No translation was returned."
            )

        return {
            "original_text": text,
            "translated_text": translated_text,
            "source_language": request.source_language,
            "target_language": request.target_language,
            "provider": "MyMemory"
        }

    except HTTPException:
        raise

    except (HTTPError, URLError, TimeoutError, ValueError):
        raise HTTPException(
            status_code=503,
            detail="Translation service is temporarily unavailable. Please try again."
        )
