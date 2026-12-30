
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

// Check whether the AfyaBridge backend is running
export async function checkBackend() {
  const response = await fetch(`${API_BASE_URL}/health`);

  if (!response.ok) {
    throw new Error("Backend connection failed.");
  }

  return response.json();
}

// Retrieve languages supported by LibreTranslate
export async function getLanguages() {
  const response = await fetch(`${API_BASE_URL}/languages`);

  if (!response.ok) {
    throw new Error("Could not retrieve supported languages.");
  }

  const languages = await response.json();

  return languages.map((language) => ({
    code: language.code,
    name: language.name,
    targets: language.targets || [],
  }));
}

// Translate text using the AfyaBridge backend
export async function translateText(text, sourceLanguage, targetLanguage) {
  const response = await fetch(`${API_BASE_URL}/translate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      source_language: sourceLanguage,
      target_language: targetLanguage,
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.detail || "Translation failed.");
  }

  return result;
}
