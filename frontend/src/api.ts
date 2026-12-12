import type { DoubtResponse, Lesson } from "./types";

const API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8765";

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
  models: () => request<{ ollama_available: boolean; model: string }>("/api/models"),
  createLesson: (content: string, title: string) =>
    request<Lesson>("/api/lessons", { method: "POST", body: JSON.stringify({ content, title, language: "hi" }) }),
  askDoubt: (question: string, lesson: Lesson, sceneId: string) =>
    request<DoubtResponse>("/api/doubts", {
      method: "POST",
      body: JSON.stringify({ question, lesson, current_scene_id: sceneId })
    })
};
