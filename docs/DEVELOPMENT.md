# Development plan

## Milestone 1 — local MVP scaffold
- React + TypeScript desktop UI and Tauri 2 wrapper.
- FastAPI local service with health, lesson generation, and contextual doubt routes.
- Ollama adapter with rule-based fallback.
- Real-time scene player; no pre-rendered MP4.
- Hindi browser speech when a Hindi voice is installed.
- Local browser persistence and Windows PowerShell development launcher.

## Milestone 2 — desktop packaging
- Bundle FastAPI as a Tauri sidecar with PyInstaller.
- Start and stop the backend with desktop app lifecycle.
- Add first-run setup wizard and model diagnostics.
- Store app data in the OS app-data directory.
- Add offline Hindi TTS with verified model licence and voice quality tests.
- Package Windows NSIS installer.

## Milestone 3 — richer teaching
- PDF/DOCX extraction with size limits.
- Source-to-scene mapping and factual coverage checks.
- Flowcharts, timelines, equations, and code walkthroughs.
- Word/phrase-level speech synchronization and subtitles.

## Milestone 4 — learning tools
- Quizzes, bookmarks, notes, revision mode, and progress.
- Local SQLite persistence and migrations.
- Portable lesson export.

## Milestone 5 — quality
- Unit, API, and end-to-end tests.
- GPU/RAM-aware model recommendations.
- Accessibility, keyboard shortcuts, and performance profiling.

## Local API
- GET /api/health
- GET /api/models
- POST /api/lessons — { content, title?, language? }
- POST /api/doubts — { question, lesson, current_scene_id }

All APIs bind to loopback. No cloud database is used.
