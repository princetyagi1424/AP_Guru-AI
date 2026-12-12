import type { DoubtResponse, Lesson } from "./types";
import { askBrowserDoubt, createBrowserLesson } from "./browser-ai";

const IS_LOCAL_APP = typeof window !== "undefined" && ["localhost", "127.0.0.1", "tauri.localhost"].includes(window.location.hostname);
// Never allow a hosted deployment to route study material to a remote API, even if a VITE_API_BASE variable is accidentally configured. Only the local desktop/dev app may use loopback FastAPI.
const API_BASE = IS_LOCAL_APP ? (import.meta.env.VITE_API_BASE || "http://127.0.0.1:8765") : "";
const MAX_CONTENT_LENGTH = 50_000;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) }
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || `Local AI service error (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string; ollama_available: boolean }>("/api/health"),
  models: async () => {
    if (!API_BASE) {
      return {
        ollama_available: false,
        model: "Browser AI · downloads on first use",
        api_available: false,
      };
    }
    try {
      const data = await request<{ ollama_available: boolean; model: string }>("/api/models");
      return {
        ...data,
        api_available: true,
        model: data.ollama_available ? data.model : "Browser AI · downloads on first use",
      };
    } catch {
      return {
        ollama_available: false,
        model: "Browser AI · downloads on first use",
        api_available: false,
      };
    }
  },
  createLesson: async (content: string, title: string, onProgress?: (message: string) => void) => {
    if (content.trim().length < 30) throw new Error("Kam se kam 30 characters ka content paste karo.");
    if (content.length > MAX_CONTENT_LENGTH) throw new Error("Content 50,000 characters se chhota rakho.");

    const status = await api.models();
    if (status.ollama_available) {
      try {
        onProgress?.("Local Ollama AI se lesson prepare ho raha hai...");
        return await request<Lesson>("/api/lessons", {
          method: "POST",
          body: JSON.stringify({ content, title, language: "hi" })
        });
      } catch (error) {
        console.warn("Local Ollama lesson generation failed; switching to browser AI.", error);
      }
    }
    return createBrowserLesson(content.trim(), title, onProgress);
  },
  askDoubt: async (question: string, lesson: Lesson, sceneId: string) => {
    const status = await api.models();
    if (status.ollama_available) {
      try {
        return await request<DoubtResponse>("/api/doubts", {
          method: "POST",
          body: JSON.stringify({ question, lesson, current_scene_id: sceneId })
        });
      } catch (error) {
        console.warn("Local Ollama doubt response failed; switching to browser AI.", error);
      }
    }
    return askBrowserDoubt(question, lesson, sceneId);
  }
};
