# AP Guru AI

Offline-first Windows desktop learning studio. Paste notes or a syllabus and teach it live in Hindi using synchronized lesson scenes, visual cards, and contextual AI doubts.

## Current milestone

- React + TypeScript desktop UI with a Tauri 2 wrapper.
- Real-time scene player (no pre-rendered MP4).
- FastAPI local backend with lesson planning and contextual doubt endpoints.
- Ollama integration with a rule-based offline fallback.
- Local-only lesson history in browser storage.
- Hindi speech through the Windows/WebView speech synthesis voice when installed.

## Requirements

- Windows 10/11
- Node.js 20+
- Python 3.11+
- Rust toolchain and Microsoft C++ Build Tools (to build the Tauri desktop app)
- Ollama (optional; recommended for stronger AI lesson scripts and doubts)

## Quick start

1. Clone this repository.
2. Run PowerShell as a normal user and execute:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\start-dev.ps1
```

This opens the local FastAPI service and Vite UI in separate terminals. Open the displayed local Vite URL to test in a browser.

## Run the desktop shell

After dependencies are installed, open a terminal:

```powershell
cd frontend
npm run tauri:dev
```

Or start both the local API and Tauri desktop shell together with `scripts/start-desktop.ps1`. The local FastAPI service is still a separate process; automatic backend sidecar packaging is a follow-up milestone.

## Optional local AI model

Install Ollama, then:

```powershell
ollama pull qwen2.5:3b
```

Set `AP_GURU_OLLAMA_MODEL=qwen2.5:3b` before starting the backend. Model quality and speed depend on hardware. Without Ollama, the app uses a limited rule-based fallback.

## Privacy and cost

Source text, lesson data, questions, and history remain on this device. The API binds to loopback only. No cloud database, telemetry, paid AI API, or remote model provider is required. Ollama model downloads require an internet connection once; inference runs locally afterward.

## Current limitations

- Real-time scene presentation is implemented; exporting a pre-rendered MP4 is intentionally not part of this configuration.
- Hindi speech depends on a Hindi-capable voice installed in Windows/WebView. Voice availability and pronunciation vary by device.
- PDF/DOCX ingestion, offline bundled TTS, automatic backend startup inside the installer, and richer animated diagrams are planned milestones.
- The offline fallback structures the supplied text but is less capable than a local LLM.

See `docs/ARCHITECTURE.md` and `docs/DEVELOPMENT.md`.
