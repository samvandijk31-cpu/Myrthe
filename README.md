# AI Website (Java + Gemini)

Een simpele AI chat-website (frontend + backend) die **Google Gemini** gebruikt via de Java SDK (`com.google.genai`) en **streaming output** terugstuurt.

## Vereisten

- Java 17+
- Maven
- Een Gemini API key als environment variable: `GEMINI_API_KEY`

## Starten (Windows PowerShell)

Zet je API key:

```powershell
$env:GEMINI_API_KEY="JOUW_API_KEY_HIER"
```

Start de server (zonder Maven te installeren):

```powershell
.\scripts\run.ps1
```

Open daarna:

- `http://localhost:8080`

## Build (optioneel)

```powershell
.\scripts\build.ps1
```

## API

- `POST /api/chat` (streaming `text/plain`)

Body voorbeeld:

```json
{
  "message": "Hoi! Leg uit wat Gemini is.",
  "model": "gemini-3-flash-preview",
  "thinkingLevel": "HIGH",
  "useSearch": false
}
```


