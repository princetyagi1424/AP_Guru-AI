# Architecture

## Product decisions

- Desktop-first Windows application.
- Hindi-first teaching with simple Hinglish allowed in explanations.
- Real-time teaching: scenes are rendered as the student advances; no full MP4 render.
- Local-only persistence: browser localStorage for MVP course history; local API has no cloud dependency.
- Local AI: Ollama on 127.0.0.1; deterministic fallback keeps the core flow usable without a model.

## Runtime topology

React/Tauri UI -> FastAPI at 127.0.0.1:8765 -> Ollama at 127.0.0.1:11434 (optional).

The frontend sends source text to the local API. The API returns a structured lesson with ordered scenes. The player renders one scene at a time, supports play/pause/next/previous, and sends the current scene/transcript to the doubt endpoint. Speech is delegated to Web Speech API in this milestone.

## Lesson contract

A lesson contains id, title, language, source summary, and scenes. Each scene contains id, title, narration, visual_type, bullets, key_terms, and estimated_seconds. Scene IDs remain stable during playback and doubt context.

## Privacy and security

- FastAPI binds only to loopback.
- CORS is limited to localhost development origins and Tauri origins.
- No external model provider or analytics.
- Source text and lesson history are stored locally by the frontend.
- Do not change the API host to 0.0.0.0 for public exposure.
