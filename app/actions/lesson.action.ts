"use server";

import { FieldValue } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { db } from "../lib/firebase";
import { readSessionUid } from "../lib/session";
import {
  DAILY_XP_GOAL,
  GEMS_PER_LESSON,
  MAX_HEARTS,
  XP_PER_QUESTION,
} from "../models/curriculum.model";
import type { UserDoc } from "../models/user.model";
import { getLesson, sessionSize } from "../repositories/curriculum.repository";
import {
  emptyDaily,
  today,
  users,
  withDefaults,
} from "../repositories/user.repository";

export type FinishResult =
  | { ok: true; xp: number; gems: number; streak: number; perfect: boolean; boosted: boolean }
  | { ok: false; error: string };

export async function finishLesson(lessonId: string, mistakes: number): Promise<FinishResult> {
  const uid = await readSessionUid();
  if (!uid) return { ok: false, error: "Sesi berakhir, silakan masuk lagi." };
  const lesson = getLesson(lessonId);
  if (!lesson || lesson.questions.length === 0) return { ok: false, error: "Pelajaran tidak ditemukan." };

  const m = Math.max(0, Math.min(Math.floor(mistakes) || 0, sessionSize(lesson)));
  const perfect = m === 0;

  const res = await tx(uid, (u) => {
    if (m >= u.hearts) {
      return {
        result: { ok: true as const, xp: 0, gems: 0, streak: u.streak, perfect: false, boosted: false },
        patch: { hearts: 0 },
      };
    }

    const correct = sessionSize(lesson) - m;
    const boosted = u.xpBoostUntil > Date.now();
    const multiplier = boosted ? 2 : 1;
    const earnedXp = correct * XP_PER_QUESTION * multiplier;
    const earnedGems = GEMS_PER_LESSON + (perfect ? 5 : 0);

    const isFirstLessonToday = u.lastActiveDate !== today();
    let newStreak = u.streak;
    let freezesUsed = 0;

    if (isFirstLessonToday) {
      if (!u.lastActiveDate) {
        newStreak = 1;
      } else {
        const yesterday = today(-1);
        if (u.lastActiveDate === yesterday) {
          newStreak = u.streak + 1;
        } else if (u.streakFreezes > 0) {
          freezesUsed = 1;
          newStreak = u.streak + 1;
        } else {
          newStreak = 1;
        }
      }
    }

    const currentDaily = u.daily.date === today() ? u.daily : emptyDaily();
    const updatedDailyXp = currentDaily.xp + earnedXp;
    const goalReachedBefore = currentDaily.xp >= DAILY_XP_GOAL;
    const goalReachedNow = updatedDailyXp >= DAILY_XP_GOAL;
    const goalDays =
      !goalReachedBefore && goalReachedNow && !u.goalDays.includes(today())
        ? [...u.goalDays, today()]
        : u.goalDays;

    const patch: Partial<UserDoc> = {
      xp: u.xp + earnedXp,
      gems: u.gems + earnedGems,
      hearts: Math.max(0, u.hearts - m),
      streak: newStreak,
      streakFreezes: Math.max(0, u.streakFreezes - freezesUsed),
      lastActiveDate: today(),
      completed: Array.from(new Set([...u.completed, lessonId])),
      perfectTotal: u.perfectTotal + (perfect ? 1 : 0),
      goalDays,
      daily: {
        date: today(),
        xp: updatedDailyXp,
        lessons: currentDaily.lessons + 1,
        perfect: currentDaily.perfect + (perfect ? 1 : 0),
        claimed: currentDaily.claimed,
      },
    };

    return {
      result: { ok: true as const, xp: earnedXp, gems: earnedGems, streak: newStreak, perfect, boosted },
      patch,
    };
  });

  revalidatePath("/", "layout");
  return res;
}

export async function tx<R>(
  uid: string,
  fn: (u: UserDoc) => { result: R; patch: Partial<UserDoc> | null },
): Promise<R> {
  const ref = users().doc(uid);
  return db.runTransaction(async (t) => {
    const snap = await t.get(ref);
    if (!snap.exists) throw new Error("User tidak ditemukan");
    const { result, patch } = fn(withDefaults(snap.data() as UserDoc));
    if (patch) t.update(ref, { ...patch, updatedAt: FieldValue.serverTimestamp() });
    return result;
  });
}
