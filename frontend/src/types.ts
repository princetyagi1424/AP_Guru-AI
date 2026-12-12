export type Scene = {
  id: string;
  title: string;
  narration: string;
  visual_type: "concept" | "steps" | "comparison" | "recap";
  bullets: string[];
  key_terms: string[];
  estimated_seconds: number;
};

export type Lesson = {
  id: string;
  title: string;
  language: string;
  source_summary: string;
  scenes: Scene[];
};

export type DoubtResponse = {
  answer: string;
  related_scene_title: string;
  provider: string;
};
