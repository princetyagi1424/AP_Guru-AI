from __future__ import annotations

import os
import uuid
from typing import Literal

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

OLLAMA_URL = os.getenv("AP_GURU_OLLAMA_URL", "http://127.0.0.1:11434")
OLLAMA_MODEL = os.getenv("AP_GURU_OLLAMA_MODEL", "qwen2.5:3b")

app = FastAPI(title="AP Guru AI Local Engine", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:1420",
        "http://localhost:1420",
        "tauri://localhost",
        "http://tauri.localhost",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class LessonRequest(BaseModel):
    content: str = Field(min_length=30, max_length=50000)
    title: str = Field(default="Mera lesson", max_length=120)
    language: Literal["hi"] = "hi"


class Scene(BaseModel):
    id: str
    title: str
    narration: str
    visual_type: Literal["concept", "steps", "comparison", "recap"]
    bullets: list[str]
    key_terms: list[str]
    estimated_seconds: int = 35


class Lesson(BaseModel):
    id: str
    title: str
    language: str
    source_summary: str
    scenes: list[Scene]


class DoubtRequest(BaseModel):
    question: str = Field(min_length=2, max_length=2000)
    lesson: Lesson
    current_scene_id: str


async def ollama_available() -> bool:
    try:
        async with httpx.AsyncClient(timeout=1.5) as client:
            response = await client.get(f"{OLLAMA_URL}/api/tags")
            return response.is_success
    except httpx.HTTPError:
        return False


async def ask_ollama(prompt: str) -> str | None:
    try:
        async with httpx.AsyncClient(timeout=90) as client:
            response = await client.post(
                f"{OLLAMA_URL}/api/generate",
                json={"model": OLLAMA_MODEL, "prompt": prompt, "stream": False},
            )
            response.raise_for_status()
            return response.json().get("response", "").strip() or None
    except (httpx.HTTPError, ValueError):
        return None


def fallback_scenes(content: str, title: str) -> list[Scene]:
    lines = [line.strip(" •\t-*") for line in content.splitlines() if line.strip()]
    chunks = []
    current = []
    for line in lines:
        current.append(line)
        if len(current) >= 3:
            chunks.append(current)
            current = []
    if current:
        chunks.append(current)
    if not chunks:
        chunks = [[content[:500]]]

    scenes: list[Scene] = [
        Scene(
            id=str(uuid.uuid4()),
            title="Aaj ka topic samjhein",
            narration=f"Namaste! Aaj hum {title} ko step by step samjhenge. Pehle iska basic idea clear karte hain, phir important points aur examples dekhenge.",
            visual_type="concept",
            bullets=["Topic ka basic meaning samjhein", "Har concept ko chhote parts mein dekhein", "Jahan doubt ho, Guru se poochhein"],
            key_terms=[title, "Introduction"],
            estimated_seconds=28,
        )
    ]
    for index, chunk in enumerate(chunks[:10], start=1):
        joined = " ".join(chunk)
        clean = joined[:420]
        scenes.append(
            Scene(
                id=str(uuid.uuid4()),
                title=f"Important point {index}",
                narration=f"Ab is point ko dhyan se samjho. {clean}. Iska matlab hai ki humein is concept ko context ke saath samajhna chahiye. Apne notes mein is point ko mark kar lo.",
                visual_type="steps",
                bullets=[part[:150] for part in chunk[:4]],
                key_terms=[word.strip(".,:;()") for word in joined.split()[:4] if len(word) > 3],
                estimated_seconds=38,
            )
        )
    scenes.append(
        Scene(
            id=str(uuid.uuid4()),
            title="Quick revision",
            narration=f"Chalo {title} ka recap karte hain. Humne basic idea dekha, important points samjhe aur unhe examples se connect kiya. Ab apna doubt poochho ya lesson dobara revise karo.",
            visual_type="recap",
            bullets=["Main definitions revise karein", "Important points ko yaad karein", "Khud se ek example explain karein"],
            key_terms=["Revision", "Practice"],
            estimated_seconds=25,
        )
    )
    return scenes


@app.get("/api/health")
async def health():
    return {"status": "ok", "ollama_available": await ollama_available()}


@app.get("/api/models")
async def models():
    available = await ollama_available()
    return {"ollama_available": available, "model": OLLAMA_MODEL if available else "offline fallback"}


@app.post("/api/lessons", response_model=Lesson)
async def create_lesson(payload: LessonRequest):
    content = payload.content.strip()
    if len(content) < 30:
        raise HTTPException(status_code=422, detail="Content bahut chhota hai. Kam se kam 30 characters paste karein.")

    prompt = f"""You are a patient Hindi teacher. Convert the supplied study material into a lesson plan.
Return ONLY valid JSON with this exact shape:
{{"scenes":[{{"title":"...","narration":"...","visual_type":"concept|steps|comparison|recap","bullets":["..."],"key_terms":["..."],"estimated_seconds":35}}]}}
Create 4 to 8 scenes. Explain accurately in simple Hindi/Hinglish. Do not invent facts. Preserve all important syllabus points. Each narration should teach, not merely repeat the source. End with a recap.
Lesson title: {payload.title}
Source material:
{content}
"""
    generated = await ask_ollama(prompt)
    scenes: list[Scene] = []
    if generated:
        import json
        try:
            data = json.loads(generated)
            for item in data.get("scenes", [])[:10]:
                scenes.append(Scene(id=str(uuid.uuid4()), **item))
        except (json.JSONDecodeError, TypeError, ValueError):
            scenes = []

    if not scenes:
        scenes = fallback_scenes(content, payload.title)

    return Lesson(
        id=str(uuid.uuid4()),
        title=payload.title,
        language="hi",
        source_summary=content[:1200],
        scenes=scenes,
    )


@app.post("/api/doubts")
async def answer_doubt(payload: DoubtRequest):
    scene = next((s for s in payload.lesson.scenes if s.id == payload.current_scene_id), None)
    if scene is None:
        raise HTTPException(status_code=404, detail="Current lesson scene nahi mila.")

    prompt = f"""Tum ek patient Hindi teacher ho. Student ke question ka simple Hindi/Hinglish mein jawab do.
Current lesson: {payload.lesson.title}
Current scene: {scene.title}
Teacher ne abhi ye samjhaya: {scene.narration}
Important terms: {", ".join(scene.key_terms)}
Student question: {payload.question}
Rules: Pehle direct answer do, phir simple example do. Agar source mein answer nahi hai to clearly bolo ki supplied notes mein ye detail nahi di gayi. 150 words ke andar raho."""
    answer = await ask_ollama(prompt)
    provider = "ollama"
    if not answer:
        answer = (
            f"Is scene ka main idea hai: {scene.narration}\n\n"
            f"Isse simple tarike se samjho: {', '.join(scene.bullets)}. "
            "Agar tum apna doubt thoda specific likhoge, to main isi lesson ke relevant point ko aur clearly break down kar sakta hoon. "
            "Note: abhi Ollama available nahi hai, isliye ye offline context-based response hai."
        )
        provider = "local fallback"
    return {"answer": answer, "related_scene_title": scene.title, "provider": provider}
