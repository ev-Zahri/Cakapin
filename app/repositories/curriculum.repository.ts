import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import {
  MAX_HEARTS,
  XP_PER_QUESTION,
  GEMS_PER_LESSON,
  DAILY_XP_GOAL,
  type Lesson,
  type Question,
  type Unit,
  type UnitJsonData,
} from "../models/curriculum.model";

/**
 * Membaca file data kurikulum JSON (Salam-Perkenalan.json)
 */
function loadSalamPerkenalanUnit(): Unit[] {
  const jsonPath = join(
    process.cwd(),
    "public",
    "Interactive-Practice",
    "a1",
    "Salam-Perkenalan.json"
  );

  if (!existsSync(jsonPath)) {
    console.warn("File Salam-Perkenalan.json tidak ditemukan di:", jsonPath);
    return [];
  }

  try {
    const raw = readFileSync(jsonPath, "utf-8");
    const data: UnitJsonData[] = JSON.parse(raw);

    return data.map((u, unitIdx) => {
      const unitNumber = unitIdx + 1;
      const lessons: Lesson[] = u.levels.map((lvl, lvlIdx) => {
        const levelNumber = lvlIdx + 1;
        // Ambil exercises dari versi 1 sebagai default/baseline
        const defaultExercises = lvl.versions?.[0]?.exercises || [];

        return {
          id: `u${unitNumber}-l${levelNumber}`,
          unit: unitNumber,
          level: levelNumber,
          title: lvl.level,
          stage: "A1",
          questions: defaultExercises,
          versions: lvl.versions,
        };
      });

      return {
        number: unitNumber,
        stage: "A1",
        title: u.title,
        color: u.color || "primary",
        lessons,
      };
    });
  } catch (err) {
    console.error("Gagal membaca atau mem-parse Salam-Perkenalan.json:", err);
    return [];
  }
}

// Inisialisasi unit yang dibaca dari file JSON
export const units: Unit[] = loadSalamPerkenalanUnit();

// Daftar semua lessons yang sudah di-flatten
export const allLessons: Lesson[] = units.flatMap((u) => u.lessons);

export function getLesson(id: string): Lesson | undefined {
  return allLessons.find((l) => l.id === id);
}

export const sessionSize = (l: Lesson) => Math.min(10, l.questions.length);

/** Mengacak array (Fisher-Yates) */
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Memilih soal untuk sesi belajar: jika ada beberapa versi di JSON, pilih salah satu versi secara acak.
 * Soal di dalam versi tersebut diacak urutannya agar pengulangan selalu bervariasi.
 */
export function pickQuestions(lesson: Lesson): Question[] {
  let sourceQuestions = lesson.questions;

  // Jika tersedia beberapa versi (misal versi 1, 2, 3 di JSON), pilih acak salah satu versi
  if (lesson.versions && lesson.versions.length > 0) {
    const randomVersion = lesson.versions[Math.floor(Math.random() * lesson.versions.length)];
    if (randomVersion?.exercises && randomVersion.exercises.length > 0) {
      sourceQuestions = randomVersion.exercises;
    }
  }

  return shuffle(sourceQuestions).slice(0, sessionSize({ ...lesson, questions: sourceQuestions }));
}

/** Lesson terbuka jika lesson sebelumnya sudah diselesaikan */
export function isUnlocked(lessonId: string, completed: string[]): boolean {
  const idx = allLessons.findIndex((l) => l.id === lessonId);
  if (idx <= 0) return true;
  return completed.includes(allLessons[idx - 1].id);
}

/** Lesson berikutnya yang belum diselesaikan */
export function nextLesson(completed: string[]): Lesson | undefined {
  return allLessons.find((l) => !completed.includes(l.id) && l.questions.length > 0);
}
