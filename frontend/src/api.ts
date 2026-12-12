import type { DoubtResponse, Lesson, Scene } from "./types";

const API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8765";
const MAX_CONTENT_LENGTH = 50_000;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(\`${API_BASE}${path}\`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) }
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || \`Local AI service error (${response.status})\`);
  }
  return response.json() as Promise<T>;
}

function splitContent(content: string): string[] {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  const paragraphs = normalized.split(/\n+/).map((part) => part.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = "";
  const flush = () => { if (current.trim()) chunks.push(current.trim()); current = ""; };

  for (const paragraph of paragraphs.length ? paragraphs : [normalized]) {
    const sentences = paragraph.match(/[^.!?।]+[.!?।]?/g) || [paragraph];
    for (const raw of sentences) {
      let sentence = raw.trim();
      while (sentence.length > 760) {
        const cut = sentence.lastIndexOf(" ", 760);
        const point = cut > 200 ? cut : 760;
        const piece = sentence.slice(0, point).trim();
        if (current && current.length + piece.length > 760) flush();
        current += (current ? " " : "") + piece;
        flush();
        sentence = sentence.slice(point).trim();
      }
      if (current && current.length + sentence.length + 1 > 760) flush();
      current += (current ? " " : "") + sentence;
    }
    flush();
  }
  flush();
  return chunks.filter(Boolean);
}

function makeBrowserLesson(content: string, title: string): Lesson {
  const chunks = splitContent(content);
  const scenes: Scene[] = [{
    id: crypto.randomUUID(),
    title: "Topic ka introduction",
    narration: \`Namaste! Aaj hum \${title} ko samjhenge. Tumhare diye hue notes ko chhote parts mein arrange kiya gaya hai. Har scene mein content padho, key points samjho aur zarurat par pause karke doubt poochho.\`,
    visual_type: "concept",
    bullets: ["Topic ka overview dekho", "Har scene ka content dhyan se padho", "Important terms ko note karo"],
    key_terms: [title, "Introduction"],
    estimated_seconds: 28
  }];

  chunks.forEach((chunk, index) => {
    const terms = chunk.split(/\s+/).filter((word) => word.replace(/[^\p{L}\p{N}]/gu, "").length > 4);
    const bullets = chunk
      .split(/(?<=[.!?।])\s+|;\s*/)
      .map((part) => part.trim())
      .filter(Boolean)
      .slice(0, 5);
    scenes.push({
      id: crypto.randomUUID(),
      title: \`Study point \${index + 1}\`,
      narration: \`Is part ko dhyan se samjho: \${chunk}. Is information ko apne words mein explain karne ki koshish karo. Agar koi term clear nahi hai, use Guru se poochho.\`,
      visual_type: "steps",
      bullets: bullets.length ? bullets : [chunk],
      key_terms: [...new Set(terms)].slice(0, 6),
      estimated_seconds: Math.max(25, Math.min(90, Math.ceil(chunk.split(/\s+/).length / 2.5)))
    });
  });

  scenes.push({
    id: crypto.randomUUID(),
    title: "Quick revision",
    narration: \`Chalo \${title} ka recap karte hain. Har study point ko ek baar phir dekho. Ab bina notes dekhe topic ko apne words mein samjhaane ki practice karo.\`,
    visual_type: "recap",
    bullets: ["Definitions revise karo", "Saare study points recall karo", "Khud se examples banao"],
    key_terms: ["Revision", "Practice"],
    estimated_seconds: 25
  });
  return { id: crypto.randomUUID(), title, language: "hi", source_summary: content, scenes };
}

function browserDoubt(question: string, lesson: Lesson, sceneId: string): DoubtResponse {
  const scene = lesson.scenes.find((item) => item.id === sceneId);
  if (!scene) throw new Error("Current lesson scene nahi mila.");
  const terms = question.toLowerCase().split(/\W+/).filter((word) => word.length > 2);
  const candidates = [...scene.bullets, scene.narration];
  const relevant = candidates.filter((item) => terms.some((term) => item.toLowerCase().includes(term)));
  const context = relevant.length ? relevant : scene.bullets;
  return {
    answer: \`Tumhara question: “\${question}”\\n\\nIs scene se related information:\\n• \${context.join("\\n• ")}\\n\\nYe browser-only mode ka context-based answer hai, full AI reasoning nahi. Detailed explanation aur examples ke liye desktop app mein local Ollama engine chalao.\`,
    related_scene_title: scene.title,
    provider: "browser context fallback"
  };
}

function isNetworkError(error: unknown): boolean {
  return error instanceof TypeError || (error instanceof Error && /failed to fetch|networkerror|load failed/i.test(error.message));
}

export const api = {
  health: () => request<{ status: string; ollama_available: boolean }>("/api/health"),
  models: async () => {
    try {
      const data = await request<{ ollama_available: boolean; model: string }>("/api/models");
      return { ...data, api_available: true };
    } catch {
      return { ollama_available: false, model: "Browser learning mode", api_available: false };
    }
  },
  createLesson: async (content: string, title: string) => {
    if (content.trim().length < 30) throw new Error("Kam se kam 30 characters ka content paste karo.");
    if (content.length > MAX_CONTENT_LENGTH) throw new Error("Content 50,000 characters se chhota rakho.");
    try {
      return await request<Lesson>("/api/lessons", { method: "POST", body: JSON.stringify({ content, title, language: "hi" }) });
    } catch (error) {
      if (!isNetworkError(error)) throw error;
      return makeBrowserLesson(content.trim(), title);
    }
  },
  askDoubt: async (question: string, lesson: Lesson, sceneId: string) => {
    try {
      return await request<DoubtResponse>("/api/doubts", {
        method: "POST",
        body: JSON.stringify({ question, lesson, current_scene_id: sceneId })
      });
    } catch (error) {
      if (!isNetworkError(error)) throw error;
      return browserDoubt(question, lesson, sceneId);
    }
  }
};
