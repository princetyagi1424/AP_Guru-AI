import asyncio

from app import main


def test_fallback_scenes_preserve_all_source_chunks():
    source = "\n".join(f"Important concept {index}: this is a detailed explanation." for index in range(1, 35))
    scenes = main.fallback_scenes(source, "Test lesson")
    joined = " ".join(scene.narration for scene in scenes)
    for index in range(1, 35):
        assert f"Important concept {index}" in joined
    assert scenes[0].visual_type == "concept"
    assert scenes[-1].visual_type == "recap"


def test_parse_generated_scenes_accepts_fenced_json():
    fence = chr(96) * 3
    raw = fence + 'json\n{"scenes":[' + (
        '{"title":"Intro","narration":"Basic idea","visual_type":"concept","bullets":["A"],"key_terms":["A"],"estimated_seconds":20},'
        '{"title":"Recap","narration":"Revision","visual_type":"recap","bullets":["B"],"key_terms":["B"],"estimated_seconds":20}'
    ) + ']}\n' + fence
    scenes = main.parse_generated_scenes(raw)
    assert len(scenes) == 2
    assert scenes[0].title == "Intro"


def test_invalid_generated_scene_is_skipped():
    raw = '{"scenes":[{"title":"","narration":"bad"},{"title":"Intro","narration":"Good","visual_type":"concept","bullets":[],"key_terms":[]},{"title":"End","narration":"Recap","visual_type":"recap","bullets":[],"key_terms":[]}]}'
    assert len(main.parse_generated_scenes(raw)) == 2


def test_create_lesson_returns_service_unavailable_when_model_fails(monkeypatch):
    async def no_model(_prompt: str):
        return None

    monkeypatch.setattr(main, "ask_ollama", no_model)
    payload = main.LessonRequest(content="This is a long enough study note that contains several important facts.", title="Test")
    try:
        asyncio.run(main.create_lesson(payload))
        assert False, "Expected a 503 instead of a misleading source-reading lesson"
    except main.HTTPException as error:
        assert error.status_code == 503


def test_doubt_returns_service_unavailable_when_model_fails(monkeypatch):
    async def no_model(_prompt: str):
        return None

    monkeypatch.setattr(main, "ask_ollama", no_model)
    scene = main.Scene(title="Intro", narration="A process waits for a resource.", visual_type="concept", bullets=["A process waits"], key_terms=["process"])
    lesson = main.Lesson(id="1", title="OS", language="hi", source_summary="source", scenes=[scene])
    payload = main.DoubtRequest(question="Why does a process wait?", lesson=lesson, current_scene_id=scene.id)
    try:
        asyncio.run(main.answer_doubt(payload))
        assert False, "Expected a 503 so the frontend can use browser-local AI"
    except main.HTTPException as error:
        assert error.status_code == 503
