# AP Guru AI

Offline-first Windows desktop learning studio. Paste notes or a syllabus and teach it live in Hindi using synchronized lesson scenes, visual cards, browser speech, and contextual AI doubts.

## Current milestone

- React + TypeScript desktop-ready UI.
- Real-time scene player (no MP4 rendering).
- FastAPI local backend with lesson planning and contextual doubt endpoints.
- Ollama integration with a deterministic offline fallback.
- Local-only storage for lesson content and history.
- Tauri 2 desktop wrapper scaffold.

## Requirements

- Windows 10/11
- Node.js 20+
- Python 3.11+
- Rust toolchain (only to build the Tauri desktop app)
- Ollama (optional, for model-backed Hindi explanations)

## Run in development

Terminal 1 — local AI backend:

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8765 --reload
```

Terminal 2 — frontend:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL. The frontend defaults to `http://127.0.0.1:8765` for the local API.

Desktop wrapper:

```powershell
cd frontend
npm run tauri:dev
```

The backend must be started separately in this milestone. See `docs/DEVELOPMENT.md`.

## Ollama setup

Install Ollama, then pull a small multilingual model suitable for your GPU:

```powershell
ollama pull qwen2.5:3b
```

Set `AP_GURU_OLLAMA_MODEL=qwen2.5:3b` before starting the backend. Model quality and speed depend on hardware. If Ollama is unavailable, lesson generation uses a local rule-based fallback; this is functional but less capable.

## Privacy

All source text, generated lessons, questions, and history remain in the local browser storage/backend process. The API binds to loopback only. No Supabase, cloud account, telemetry, or paid AI API is required in this local-first desktop build.

## Scope and limitations

The player generates and presents lesson scenes live in the UI; it does not export a pre-rendered MP4. Speech uses the device's Hindi-capable browser/OS speech synthesis voice when available. Offline Hindi voice availability varies by Windows installation. A later milestone can bundle an offline TTS engine and package the backend as a Tauri sidecar.
