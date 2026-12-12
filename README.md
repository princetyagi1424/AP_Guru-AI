# AP Guru AI

AP Guru AI turns pasted syllabus, notes, or summaries into a scene-based Hindi learning experience. It is designed as an offline-first Windows desktop app, with a browser demo that can be hosted on Vercel.

## Live web version

The Vercel web version runs in browser-only mode when the local API is unavailable. It creates a structured lesson from pasted text, stores lesson history in this browser's local storage, and uses the browser's Hindi speech synthesis voice when available.

**Web demo limitation:** Browser-only mode uses a lightweight rule-based lesson builder and contextual response fallback. It does not run Ollama or the FastAPI backend in Vercel. Advanced local AI generation is available in the desktop/local setup below.

## Desktop / local AI setup

- React + TypeScript UI with a Tauri 2 Windows desktop wrapper.
- FastAPI local backend for lesson planning and contextual doubt endpoints.
- Optional Ollama integration (recommended model: `qwen2.5:3b`).
- Local-only lesson history in browser storage.
- Hindi speech through the Windows/WebView speech synthesis voice when installed.

### Requirements

- Windows 10/11
- Node.js 20+
- Python 3.11+
- Rust toolchain and Microsoft C++ Build Tools (to build the Tauri desktop app)
- Ollama (optional)

### Quick start

Clone the repository, then run PowerShell:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\start-dev.ps1
```

This starts the FastAPI service and Vite UI in separate terminals.

### Run the desktop shell

```powershell
cd frontend
npm run tauri:dev
```

Or use `scripts/start-desktop.ps1`. The local FastAPI service is still a separate process; automatic backend sidecar packaging is a follow-up milestone.

### Optional local AI model

```powershell
ollama pull qwen2.5:3b
```

Set `AP_GURU_OLLAMA_MODEL=qwen2.5:3b` before starting the backend. Without Ollama, the backend uses a limited rule-based fallback.

## Privacy and cost

- Browser web mode stores lesson history in browser local storage. Pasted content is processed in the browser unless a local API has explicitly been configured.
- Desktop/local mode sends content only to the loopback FastAPI service; Ollama inference runs on the same device.
- No cloud database or paid AI API is required by the current implementation.

## Current limitations

- Real-time scene presentation is implemented; exporting a pre-rendered MP4 is not included.
- Hindi speech depends on a Hindi-capable voice installed in the browser/Windows.
- PDF/DOCX ingestion, offline bundled TTS, automatic backend startup inside the installer, and richer animated diagrams are planned.
- Browser-only fallback is less capable than Ollama-backed lesson generation and doubt solving.

See `docs/ARCHITECTURE.md` and `docs/DEVELOPMENT.md`.
