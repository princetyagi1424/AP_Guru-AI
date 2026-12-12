import type { DoubtResponse, Lesson, Scene } from "./types";

const MODEL_ID = "onnx-community/Qwen2.5-0.5B-Instruct";
type Generator = (input: string | Array<{ role: string; content: string }>, options?: Record<string, unknown>) => Promise<Array<{ generated_text?: string | Array<{ role?: string; content?: string }> }>>;
let generatorPromise: Promise<Generator> | null = null;

function getText(result: Array<{ generated_text?: string | Array<{ role?: string; content?: string }> }>): string {
  const value = result?.[0]?.generated_text;
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return String(value[value.length - 1]?.content || "").trim();
  return "";
}

async function loadGenerator(): Promise<Generator> {
  if (!generatorPromise) {
    generatorPromise = (async () => {
      const { pipeline, env } = await import("@huggingface/transformers");
      env.allowRemoteModels = true;
      env.allowLocalModels = false;

      const create = async (device: "webgpu" | "wasm") =>
        await pipeline("text-generation", MODEL_ID, {
          device,
          dtype: "q4",
        }) as unknown as Generator;

      if ("gpu" in navigator) {
        try {
          return await create("webgpu");
        } catch (error) {
          console.warn("WebGPU model init failed; trying CPU/WASM.", error);
        }
      }
      return await create("wasm");
    })().catch((error) => {
      generatorPromise = null;
      throw error;
    });
  }
  return generatorPromise;
}

async function generateText(prompt: string, maxNewTokens = 420): Promise<string> {
  const generator = await loadGenerator();
  const output = await generator([{ role: "user", content: prompt }], {
    max_new_tokens: maxNewTokens,
    do_sample: false,
    repetition_penalty: 1.08,
  });
  const text = getText(output);
  if (!text) throw new Error("Browser AI ne empty response diya. Dobara try karo.");
  return text;
}

function parseJsonObject(raw: string): Record<string, unknown> {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("AI response format samajh nahi aaya. Dobara generate karo.");
  return JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
}

function splitIntoTopics(source: string, maxChars = 2600): string[] {
  const paragraphs = source.replace(/\r/g, "").split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const topics: string[] = [];
  let current = "";
  for (const paragraph of paragraphs.length ? paragraphs : [source.trim()]) {
    const sentences = paragraph.match(/[^.!?।]+[.!?।]?/g) || [paragraph];
    for (const raw of sentences) {
      let sentence = raw.trim();
      while (sentence.length > maxChars) {
        const cut = sentence.lastIndexOf(" ", maxChars);
        const point = cut > 300 ? cut : maxChars;
        const part = sentence.slice(0, point).trim();
        if (current) topics.push(current);
        topics.push(part);
        current = "";
        sentence = sentence.slice(point).trim();
      }
      if (current && current.length + sentence.length + 1 > maxChars) {
        topics.push(current);
        current = "";
      }
      current = [current, sentence].filter(Boolean).join(" ");
    }
    if (current) {
      topics.push(current);
      current = "";
    }
  }
  if (current) topics.push(current);
  return topics.filter(Boolean);
}

function cleanList(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item).trim()).filter(Boolean).slice(0, limit);
}

function sceneFrom(data: Record<string, unknown>, index: number): Scene {
  const title = String(data.title || `Concept ${index + 1}`).slice(0, 160);
  const narration = String(data.narration || "").trim();
  if (narration.length < 40) throw new Error("AI explanation incomplete thi. Dobara try karo.");
  const visual = String(data.visual_type || "concept");
  return {
    id: crypto.randomUUID(),
    title,
    narration,
    visual_type: ["concept", "steps", "comparison", "recap"].includes(visual) ? visual as Scene["visual_type"] : "concept",
    bullets: cleanList(data.bullets, 6),
    key_terms: cleanList(data.key_terms, 8),
    estimated_seconds: Math.max(20, Math.min(150, Number(data.estimated_seconds) || Math.ceil(narration.split(/\s+/).length / 2.2))),
  };
}

export async function createBrowserLesson(content: string, title: string): Promise<Lesson> {
  const topics = splitIntoTopics(content);
  if (!topics.length) throw new Error("Study material read nahi ho paya.");
  if (topics.length > 20) throw new Error("Browser AI ke liye content bahut bada hai. 20,000–25,000 characters tak ka material ek lesson mein use karo; bade syllabus ko chapters mein divide karo.");

  const scenes: Scene[] = [];
  for (let index = 0; index < topics.length; index += 1) {
    const prompt = `You are an excellent patient Indian teacher teaching a beginner in simple Hindi/Hinglish.
Teach the following study concept, do NOT translate it sentence-by-sentence or copy the source.
Explain what it means, why it matters, how it works, and give one accurate everyday or academic example when possible. Define technical words simply. Preserve formulas, definitions, conditions and facts exactly. Never invent a fact or example that changes the concept. If the source is incomplete, say what is missing instead of guessing.
Return ONLY one valid JSON object with keys: title (short), narration (natural spoken explanation, 100-170 words), visual_type (concept/steps/comparison), bullets (3-5 short teaching points), key_terms (2-6 terms), estimated_seconds (integer).
Lesson: ${title}
Concept ${index + 1} of ${topics.length}:
<SOURCE>
${topics[index]}
</SOURCE>`;
    const raw = await generateText(prompt, 360);
    scenes.push(sceneFrom(parseJsonObject(raw), index));
  }

  const recapRaw = await generateText(`Create a concise final revision scene for this lesson in simple Hindi/Hinglish. Return ONLY JSON with title, narration (60-100 words), visual_type:"recap", bullets (3-5), key_terms (up to 6), estimated_seconds (integer). Cover the main concepts without adding new facts. Lesson: ${title}. Covered concepts: ${scenes.map((scene) => scene.title).join("; ")}.`, 240);
  scenes.push(sceneFrom(parseJsonObject(recapRaw), scenes.length));

  return {
    id: crypto.randomUUID(),
    title,
    language: "hi",
    source_summary: content.slice(0, 1200),
    scenes,
  };
}

export async function askBrowserDoubt(question: string, lesson: Lesson, sceneId: string): Promise<DoubtResponse> {
  const scene = lesson.scenes.find((item) => item.id === sceneId);
  if (!scene) throw new Error("Current lesson scene nahi mila.");
  const answer = await generateText(`You are a patient expert tutor. Answer the student's question in simple Hindi/Hinglish.
Use the current scene as primary context. Explain step by step, define terms, and give one relevant example. Do not merely repeat the narration. Do not invent details; if the supplied lesson does not contain enough information, clearly separate general knowledge from the lesson.
Keep the answer useful and under 220 words.
Lesson: ${lesson.title}
Scene: ${scene.title}
Explanation: ${scene.narration}
Key points: ${scene.bullets.join("; ")}
Student question: ${question}`, 300);
  return { answer, related_scene_title: scene.title, provider: "browser local AI" };
}

export function browserAiStatus(): string {
  return "On-device AI · downloads on first use";
}
