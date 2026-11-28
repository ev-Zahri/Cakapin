// Model domain kurikulum & soal latihan interaktif

export type QuestionType = "choice" | "arrange";

export type BaseExercise = {
  type: QuestionType;
  prompt: string;
  hint?: string;
};

export type ChoiceExercise = BaseExercise & {
  type: "choice";
  options: string[];
  answer: string;
};

export type ArrangeExercise = BaseExercise & {
  type: "arrange";
  words: string[];
  answer: string[];
};

export type Question = ChoiceExercise | ArrangeExercise;

export type LessonVersion = {
  version: number;
  exercises: Question[];
};

export type LevelData = {
  level: string;
  versions: LessonVersion[];
};

export type UnitJsonData = {
  title: string;
  color: "primary" | "gem" | "streak" | "ruby";
  levels: LevelData[];
};

export type Stage = "A1" | "A2" | "B1" | "B2";

export type Lesson = {
  id: string; // contoh: "u1-l1"
  unit: number;
  level: number;
  title: string;
  stage: Stage;
  questions: Question[];
  versions?: LessonVersion[];
};

export type Unit = {
  number: number;
  stage: Stage;
  title: string;
  color: "primary" | "gem" | "streak" | "ruby";
  lessons: Lesson[];
};

export const MAX_HEARTS = 5;
export const XP_PER_QUESTION = 5;
export const GEMS_PER_LESSON = 10;
export const DAILY_XP_GOAL = 30;
