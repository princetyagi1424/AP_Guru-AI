import type { DoubtResponse, Lesson, Scene } from "./types";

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

function makeBrowserLesson(content: string, title: string): Lesson {
  const lines = content.split(/\n+/).map((line) => line.trim().replace(/^[•*\-\d.)\s]+/, "")).filter(Boolean);
  const sourceParts = lines.length ? lines : [content.trim()];
  const chunks: string[][] = [];
  for (let i = 0; i < sourceParts.length; i += 3) chunks.push(sourceParts.slice(i, i + 3));
  const scenes: Scene[] = [{
    id: crypto.randomUUID(),
    title: "Topic ka introduction",
    narration: `Namaste! Aaj hum ${title} ko step by step samjhenge. Sabse pehle diye gaye notes ka overview dekhenge. Har point ko dhyan se padho aur zarurat padne par pause karke revise karo.`,
    visual_type: "concept",
    bullets: ["Topic ka basic idea samjho", "Important points ko identify karo", "Examples ke saath revise karo"],
    key_terms: [title, "Introduction"],
    estimated_seconds: 28
  }];
  chunks.slice(0, 12).forEach((chunk, index) => {
    const text = chunk.join(" ");
    scenes.push({
      id: crypto.randomUUID(),
      title: `Important point ${index + 1}`,
      narration: `Ab is point ko samjho: ${text}. Isse apne words mein explain karne ki koshish karo. Agar koi term unfamiliar hai, use notes mein mark kar lo.`,
      visual_type: "steps",
      bullets: chunk.slice(0, 4),
      key_terms: text.split(/\s+/).filter((word) => word.length > 4).slice(0, 5),
      estimated_seconds: 35
    });
  });
  scenes.push({
    id: crypto.randomUUID(),
    title: "Quick revision",
    narration: `Chalo ${title} ka recap karte hain. Upar diye gaye sabhi important points ko ek baar phir padho. Ab bina notes dekhe topic ko explain karne ki practice karo.`,
    visual_type: "recap",
    bullets: ["Definitions revise karo", "Important points recall karo", "Khud se examples banao"],
    key_terms: ["Revision", "Practice"],
    estimated_seconds: 25
  });
  return { id: crypto.randomUUID(), title, language: "hi", source_summary: content.slice(0, 1200), scenes };
}

export const api = {
  health: () => request<{ status: string; ollama_available: boolean }>("/api/health"),
  models: async () => {
    try { return await request<{ ollama_available: boolean; model: string }>("/api/models"); }
    catch { return { ollama_available: false, model: "Browser learning mode" }; }
  },
  createLesson: async (content: string, title: string) => {
    try {
      return await request<Lesson>("/api/lessons", { method: "POST", body: JSON.stringify({ content, title, language: "hi" }) });
    } catch {
      return makeBrowserLesson(content, title);
    }
  },
  askDoubt: async (question: string, lesson: Lesson, sceneId: string) => {
    try {
      return await request<DoubtResponse>("/api/doubts", {
        method: "POST",
        body: JSON.stringify({ question, lesson, current_scene_id: sceneId })
      });
    } catch {
      const scene = lesson.scenes.find((item) => item.id === sceneId);
      if (!scene) throw new Error("Current lesson scene nahi mila.");
      return {
        answer: `Is scene ka main point hai: ${scene.narration}\n\nImportant points: ${scene.bullets.join("; ")}. Browser-only mode mein advanced AI reasoning available nahi hai. Behtar jawab ke liye desktop app ke saath local Ollama engine start karo.`,
        related_scene_title: scene.title,
        provider: "browser fallback"
      };
    }
  }
};
