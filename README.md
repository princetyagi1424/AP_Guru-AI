# AP Guru AI

AP Guru AI turns pasted syllabus, notes, or summaries into a scene-based Hindi learning experience with spoken narration and contextual doubts.

## Free AI engines

AP Guru AI does not require a paid API, API key, subscription, or cloud AI account.

1. **Browser AI (default for web users):** Runs a small quantized Qwen2.5 model directly on the user's device through Transformers.js. It tries WebGPU first and falls back to CPU/WASM. Ollama is not required.
2. **Ollama (optional):** Local desktop users can run the larger `qwen2.5:3b` model through the FastAPI service for stronger explanations.

The browser model is downloaded from Hugging Face on first use (the Q4 model file is approximately 786 MB). An internet connection and sufficient free storage/RAM are required for the first download and model initialization. The browser may cache model files for later use, but offline availability depends on browser storage and cache retention. Browser AI quality and speed depend on the device; the compact model is less capable than larger desktop models. WebGPU is faster when supported; CPU/WASM works on more devices but can be slow.

**Compatibility note:** No browser-based AI can be guaranteed to run on every computer or phone. Very old devices, restrictive browsers, low-memory devices, or browsers without required WebAssembly support may not run local inference. In that case the app must show an honest error rather than pretend that a rule-based fallback is AI.

## Live web version

The Vercel web app runs the browser AI locally on each visitor's device. The website hosts the interface and static application files; it does not host an AI inference server. Study material and doubt questions are sent to the local model in the browser, not to a paid AI API.

## Desktop / local AI setup

- React + TypeScript + Vite frontend.
- FastAPI local backend for lesson planning and doubt endpoints.
- Optional Ollama integration (recommended desktop model: `qwen2.5:3b`).
- Tauri 2 Windows desktop wrapper.
- Lesson history stored in the current browser's local storage.
- Hindi narration through browser/Windows Speech Synthesis when a Hindi voice is installed.

### Requirements

- Windows 10/11
- Node.js 20+
- Python 3.11+
- Rust toolchain and Microsoft C++ Build Tools (only to build the Tauri desktop app)
- Ollama is optional

### Quick start

Clone the repository, then run PowerShell:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\start-dev.ps1
```

### Optional stronger local AI

Install Ollama, then run:

```powershell
ollama pull qwen2.5:3b
```

Set `AP_GURU_OLLAMA_MODEL=qwen2.5:3b` before starting the backend. If Ollama is not installed or the model is unavailable, the frontend uses browser AI instead.

## Privacy and cost

- No paid AI API, subscription, API key, or billing is used by the app.
- Browser AI inference runs on the visitor's device. Model files are downloaded from Hugging Face on first use.
- Desktop/local mode sends content to the loopback FastAPI service; Ollama inference runs on the same device.
- Lesson history is stored in browser local storage.
- The public website does not send lesson text to an AP Guru cloud backend.

## Current limitations

- Browser model is compact; larger desktop Ollama models generally produce better teaching and reasoning.
- Browser model generation may be slow on CPU-only or low-memory devices.
- First-time model download is large and requires internet.
- Hindi speech depends on a Hindi-capable browser/Windows voice.
- Exporting a pre-rendered MP4, PDF/DOCX ingestion, bundled offline model files, bundled TTS, and automatic backend sidecar packaging are not included yet.

See `docs/FREE_AND_PRIVACY.md` for the no-paid-AI and privacy rules, plus `docs/ARCHITECTURE.md` and `docs/DEVELOPMENT.md`.
