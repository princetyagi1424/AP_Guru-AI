# Free-use and privacy policy

## Product-level cost guarantee

AP Guru AI does not integrate a paid AI provider, paid inference endpoint, payment gateway, subscription checkout, API-key field, metered AI credits, or in-app purchase. A normal learner does not need to create an AI-provider account or enter a card.

- Hosted web mode runs Transformers.js and the quantized Qwen2.5-0.5B-Instruct model in the learner's browser.
- Model files are downloaded from the public Hugging Face model repository on first use. This is a large download; ordinary internet/data charges from a user's ISP or mobile carrier may still apply.
- Optional desktop mode can use Ollama on the same computer. Ollama is not required for the hosted web app.
- Lesson history is stored in browser local storage. Browser inference does not send lesson text or questions to an AP Guru inference server.
- The application does not require a database, account system, paid backend, or cloud AI secret.

## Third-party service limits

The app's AI design does not create per-request AI charges. Hosting and source-control providers still control their own plan limits, quotas, terms, and billing policies. A project owner must keep hosting on a no-cost plan, avoid enabling paid add-ons, and review provider usage/billing settings separately. No software can guarantee that an independently managed hosting account will never incur charges.

Free hosting and public model downloads can have rate limits, availability changes, or usage restrictions. AP Guru AI does not promise unlimited bandwidth or unlimited compute.

## First-use and device requirements

- The first browser AI use requires an internet connection to download model/runtime files.
- The model is approximately 786 MB in Q4 format; storage, RAM, browser cache retention, GPU drivers, and WebAssembly support vary by device.
- WebGPU is preferred; WASM/CPU is the fallback and may be slow.
- The browser may retain downloaded files, but AP Guru AI cannot guarantee that every browser keeps the cache or can run offline after the first visit.
- No universal compatibility claim is made for every phone or computer.

## Data flow

| Mode | Where inference happens | What leaves the device |
|---|---|---|
| Hosted browser AI | Learner's browser | Model/runtime downloads from public CDNs; lesson text and doubts stay in the browser |
| Local desktop + Ollama | User's computer | Model downloads only when the user installs/pulls a model |
| Local desktop + browser fallback | User's WebView | Model/runtime downloads from public CDNs; lesson text and doubts stay local |

The hosted site is a static frontend. It must not be configured with a remote VITE_API_BASE; the frontend deliberately ignores remote API configuration and only allows loopback FastAPI in local desktop/development mode.

## Product rules for future changes

1. Do not add paid AI APIs or any cloud inference endpoint.
2. Do not add payment, subscription, credit, or billing flows.
3. Do not make API keys or provider accounts a requirement.
4. Keep AI inference on-device by default.
5. If local inference cannot run, show an honest compatibility/error message; never echo the student's notes and pretend that AI taught them.
6. Before adding a dependency or hosted service, verify that the core user flow remains usable without a paid plan or billing account.
