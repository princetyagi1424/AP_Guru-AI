# Architecture

## Product decisions

- Hindi-first teaching in simple Hindi/Hinglish.
- AI inference must run on the user's device; no hosted paid inference service.
- Ollama is optional, not a prerequisite for web or desktop users.
- Browser AI is the default fallback for visitors without a working Ollama service.
- Never present copied source text or a rule-based echo as an AI-generated lesson.
- Lesson history is stored locally in browser localStorage.
- Narration uses the browser/WebView Speech Synthesis API when a Hindi voice exists.

## Runtime topology

### Hosted web app

Static Vite app -> Transformers.js -> ONNX Qwen2.5-0.5B-Instruct running in the visitor's browser.

The app tries WebGPU and falls back to WASM/CPU. Model files and WASM runtime assets are downloaded from Hugging Face/CDN on first use and cached by the browser where possible. Tauri CSP explicitly permits these model origins and WebAssembly workers/evaluation. No lesson text or doubt question is sent to an AP Guru backend for browser inference.

### Local desktop development

React/Tauri UI -> optional FastAPI at 127.0.0.1:8765 -> optional Ollama at 127.0.0.1:11434.

If Ollama is missing, unavailable, or fails to return valid structured output, the frontend switches to browser-local AI. The FastAPI service returns HTTP 503 rather than a misleading source-reading fallback.

## Lesson contract

A lesson contains id, title, language, source summary, and ordered scenes. Each scene contains id, title, narration, visual_type, bullets, key_terms, and estimated_seconds. Scene IDs remain stable during playback and doubt context.

Browser generation groups input into bounded topics, asks the local model to explain each topic in its own words, validates the returned JSON, and creates a recap. A model failure is surfaced to the user; the app does not silently substitute the original notes.

## Privacy and security

- Browser inference executes on the user's device.
- Model artifacts are fetched from the public Hugging Face model repository on first use.
- Study material and doubts are not sent to a paid inference API.
- FastAPI binds only to loopback.
- CORS is limited to localhost development and Tauri origins.
- Do not change the API host to 0.0.0.0 for public exposure.

## Compatibility

WebGPU is preferred where supported. WASM/CPU is the fallback, but can be slow and memory-intensive. Browser support, available RAM, storage quota, GPU drivers, and cache retention vary; universal compatibility and offline first-run use cannot be guaranteed.
