# Development plan

## Milestone 1 — Foundation (implemented scaffold)

- React + TypeScript app and Tauri 2 wrapper.
- FastAPI local service with health, lesson generation, and contextual doubt routes.
- Local Ollama adapter and offline fallback.
- Real-time scene player and browser speech synthesis.
- Local browser persistence.

## Milestone 2 — Desktop packaging

- Bundle Python API as a Tauri sidecar using PyInstaller.
- Add first-run setup wizard and model availability diagnostics.
- Configure signed Windows installer and app data directory.
- Add offline Hindi TTS engine with verified redistribution licence.

## Milestone 3 — Better teaching

- PDF/DOCX extraction with explicit size limits.
- Better lesson segmentation and citation/source mapping.
- Rich visual scene types: flowcharts, timelines, equations, code walkthroughs.
- Speech timing and word-level subtitle synchronization.

## Milestone 4 — Learning tools

- Quizzes, bookmarks, notes, revision mode, and progress analytics.
- Local SQLite database and migration management.
- Export lesson package to portable JSON/HTML.

## Milestone 5 — Quality

- Unit, API, and end-to-end tests.
- GPU/RAM-aware model recommendations.
- Accessibility, keyboard shortcuts, and performance profiling.

## API

- GET /api/health
- POST /api/lessons — { content, title?, language? }
- POST /api/doubts — { question, lesson, current_scene_id }
- GET /api/models — Ollama availability and configured model

All endpoints are local. No cloud database is used.
