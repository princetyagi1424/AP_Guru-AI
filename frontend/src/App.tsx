import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, BrainCircuit, ChevronLeft, ChevronRight, CircleHelp, Cpu, GraduationCap, Headphones, LoaderCircle, MessageCircle, Pause, Play, Plus, RotateCcw, Send, Sparkles, Volume2, Wifi, WifiOff } from "lucide-react";
import { api } from "./api";
import type { Lesson } from "./types";

const STORAGE_KEY = "ap-guru-local-lessons";
type SavedLesson = { id: string; title: string; lesson: Lesson; savedAt: string };

export default function App() {
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);
  const [model, setModel] = useState("offline fallback");
  const playingRef = useRef(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const [saved, setSaved] = useState<SavedLesson[]>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as SavedLesson[]; }
    catch { return []; }
  });

  const scene = lesson?.scenes[sceneIndex];
  const progress = lesson ? Math.round(((sceneIndex + 1) / lesson.scenes.length) * 100) : 0;
  const wordCount = useMemo(() => content.trim() ? content.trim().split(/\s+/).length : 0, [content]);

  useEffect(() => {
    api.models().then((data) => { setConnected(true); setModel(data.ollama_available ? data.model : "offline fallback"); })
      .catch(() => { setConnected(false); setModel("API not running"); });
  }, []);

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); }, [saved]);

  // Speech completion advances the lesson. The timer is only a fallback on systems
  // without Web Speech support, so a scene can never advance twice.
  useEffect(() => {
    if (!scene || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(scene.narration);
    utterance.lang = "hi-IN";
    utterance.rate = 0.94;
    utterance.onend = () => {
      if (!playingRef.current) return;
      if (sceneIndex < (lesson?.scenes.length || 1) - 1) setSceneIndex((i) => i + 1);
      else { playingRef.current = false; setPlaying(false); }
    };
    utterance.onerror = () => { playingRef.current = false; setPlaying(false); };
    utteranceRef.current = utterance;
    if (playingRef.current) window.speechSynthesis.speak(utterance);
    return () => { window.speechSynthesis.cancel(); utteranceRef.current = null; };
  }, [sceneIndex, lesson]);

  useEffect(() => {
    if (!playing || !scene || typeof window.speechSynthesis !== "undefined") return;
    const timer = window.setTimeout(() => {
      if (sceneIndex < (lesson?.scenes.length || 1) - 1) setSceneIndex((i) => i + 1);
      else { playingRef.current = false; setPlaying(false); }
    }, Math.max(12, scene.estimated_seconds) * 1000);
    return () => window.clearTimeout(timer);
  }, [playing, sceneIndex, scene, lesson]);

  async function generate() {
    if (content.trim().length < 30) { setError("Kam se kam 30 characters ka syllabus ya summary paste karo."); return; }
    setBusy(true); setError(""); setAnswer(""); setPlaying(false);
    try {
      const result = await api.createLesson(content.trim(), title.trim() || "Mera naya lesson");
      setLesson(result); setSceneIndex(0);
      setSaved((items) => [{ id: result.id, title: result.title, lesson: result, savedAt: new Date().toISOString() }, ...items.filter(x => x.id !== result.id)].slice(0, 30));
    } catch (e) { setError(e instanceof Error ? e.message : "Lesson generate nahi ho saka."); }
    finally { setBusy(false); }
  }

  async function ask() {
    if (!lesson || !scene || !question.trim()) return;
    playingRef.current = false; setPlaying(false);
    if ("speechSynthesis" in window) window.speechSynthesis.pause();
    setAsking(true); setError("");
    try {
      const result = await api.askDoubt(question.trim(), lesson, scene.id);
      setAnswer(result.answer); setQuestion("");
    } catch (e) { setError(e instanceof Error ? e.message : "Doubt solve nahi hua."); }
    finally { setAsking(false); }
  }

  function togglePlay() {
    if (!lesson) return;
    if (playingRef.current) {
      playingRef.current = false; setPlaying(false);
      if ("speechSynthesis" in window) window.speechSynthesis.pause();
    } else {
      playingRef.current = true; setPlaying(true);
      if ("speechSynthesis" in window && utteranceRef.current) {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
        else if (!window.speechSynthesis.speaking) window.speechSynthesis.speak(utteranceRef.current);
      }
    }
  }
  function changeScene(index: number) {
    playingRef.current = false; setPlaying(false); setSceneIndex(index); setAnswer("");
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }
  function openSaved(item: SavedLesson) { setLesson(item.lesson); changeScene(0); setError(""); }
  function reset() {
    playingRef.current = false; setLesson(null); setSceneIndex(0); setPlaying(false); setAnswer(""); setError("");
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><GraduationCap size={23}/></div><div><b>AP Guru AI</b><small>YOUR PERSONAL AI TEACHER</small></div></div>
        <button className="new-button" onClick={reset}><Plus size={17}/> New lesson</button>
        <div className="side-label">YOUR LIBRARY</div>
        <div className="library">
          {saved.length === 0 && <p className="empty-library">Abhi koi lesson save nahi hai.</p>}
          {saved.map(item => <button className={lesson?.id === item.id ? "library-item active" : "library-item"} key={item.id} onClick={() => openSaved(item)}><BookOpen size={15}/><span>{item.title}</span></button>)}
        </div>
        <div className="sidebar-bottom"><div className="local-badge"><span className={connected ? "status-dot online" : "status-dot"}></span><span>{connected ? "Local engine connected" : "Local engine unavailable"}</span></div><small>Private by design · Stored on this device</small></div>
      </aside>
      <main className="main-area">
        <header className="topbar"><div><span className="eyebrow">LEARN AT YOUR OWN PACE</span><h1>{lesson ? lesson.title : "Aaj kya seekhna hai?"}</h1></div><div className="engine-pill">{connected ? <Wifi size={15}/> : <WifiOff size={15}/>}<span>{model}</span></div></header>
        {!lesson ? (
          <section className="create-layout">
            <div className="intro-card"><div className="glow-orb"></div><div className="intro-icon"><Sparkles size={22}/></div><span className="eyebrow">FROM NOTES TO UNDERSTANDING</span><h2>Apna content do.<br/><em>AI se samajhna shuru karo.</em></h2><p>Apna syllabus, class notes ya summary paste karo. AP Guru use chhote lessons mein todkar Hindi mein samjhayega.</p><div className="feature-row"><span><BrainCircuit size={15}/> Smart lesson</span><span><Headphones size={15}/> Hindi voice</span><span><CircleHelp size={15}/> Ask doubts</span></div></div>
            <div className="input-card"><div className="card-heading"><div><h3>Start learning</h3><p>Paste your syllabus or summary below</p></div><span className="private-tag"><Cpu size={13}/> LOCAL ONLY</span></div>
              <label>Lesson title <span>Optional</span></label><input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Operating System — Deadlock"/>
              <label>Your content <span>{wordCount} words</span></label><textarea value={content} onChange={e => setContent(e.target.value)} placeholder={"Yahan apna syllabus ya AI-generated summary paste karo...\n\nExample:\nDeadlock is a situation where processes wait indefinitely for resources..."} rows={9}/>
              {error && <div className="error-message">{error}</div>}
              <button className="primary-button" onClick={generate} disabled={busy || content.trim().length < 30}>{busy ? <><LoaderCircle className="spin" size={17}/> Lesson prepare ho raha hai...</> : <><Sparkles size={17}/> Create interactive lesson</>}</button>
              <p className="hint">Your content stays on this computer. No paid AI API required.</p>
            </div>
          </section>
        ) : (
          <section className="learning-layout">
            <div className="lesson-main">
              <div className="stage-card">
                <div className="stage-top"><span className="live-tag"><span/> LIVE LESSON</span><span>SCENE {sceneIndex + 1} / {lesson.scenes.length}</span></div>
                <div className="visual-stage"><div className="visual-grid"></div><div className="visual-content">
                  <span className="scene-kicker">CONCEPT {String(sceneIndex + 1).padStart(2, "0")}</span><h2>{scene?.title}</h2><div className="visual-divider"></div>
                  <ul>{scene?.bullets.map((bullet, i) => <li key={i}><span className="bullet-icon">✦</span>{bullet}</li>)}</ul>
                  <div className="keyword-row">{scene?.key_terms.map(term => <span key={term}>{term}</span>)}</div>
                </div><div className="teacher-orb"><div className="teacher-face">गुरु</div><span>AI TEACHER</span></div></div>
                <div className="narration-box"><Volume2 size={17}/><p>{scene?.narration}</p></div>
                <div className="player-controls"><button onClick={() => changeScene(Math.max(0, sceneIndex - 1))} disabled={sceneIndex === 0}><ChevronLeft/></button><button className="play-button" onClick={togglePlay}>{playing ? <Pause fill="currentColor"/> : <Play fill="currentColor"/>}{playing ? "Pause" : "Play lesson"}</button><button onClick={() => changeScene(Math.min(lesson.scenes.length - 1, sceneIndex + 1))} disabled={sceneIndex === lesson.scenes.length - 1}><ChevronRight/></button><button className="restart-button" onClick={() => changeScene(0)}><RotateCcw size={16}/></button></div>
                <div className="progress-wrap"><div className="progress-track"><span style={{ width: progress + "%" }}/></div><span>{progress}% complete</span></div>
              </div>
              <div className="transcript-card"><div className="section-title"><BookOpen size={17}/> Teacher is explaining</div><p>{scene?.narration}</p></div>
            </div>
            <aside className="doubt-panel">
              <div className="doubt-header"><div className="doubt-icon"><MessageCircle size={18}/></div><div><h3>Ask your Guru</h3><p>Current scene ke context mein poochho</p></div></div>
              <div className="context-chip"><span className="status-dot online"></span> Context: {scene?.title}</div>
              <div className="doubt-body"><div className="guru-message"><div className="mini-avatar">गु</div><p>Namaste! Is topic mein kya doubt hai? Main ise simple Hindi aur examples ke saath samjhaunga.</p></div>
                {answer && <div className="answer-card"><b>Guru ka jawab</b><p>{answer}</p></div>}
              </div>
              <div className="question-box"><textarea value={question} onChange={e => setQuestion(e.target.value)} placeholder="Apna doubt yahan likho..." rows={3}/><button onClick={ask} disabled={asking || !question.trim()}>{asking ? <LoaderCircle className="spin"/> : <Send size={16}/>}</button></div>
              <p className="panel-hint">Doubt poochte hi lesson pause ho jayega.</p>
              {error && <div className="error-message">{error}</div>}
              <div className="scene-list"><div className="section-title">Lesson chapters</div>{lesson.scenes.map((item, i) => <button key={item.id} className={i === sceneIndex ? "scene-link current" : "scene-link"} onClick={() => changeScene(i)}><span>{String(i + 1).padStart(2, "0")}</span>{item.title}</button>)}</div>
            </aside>
          </section>
        )}
      </main>
    </div>
  );
}
