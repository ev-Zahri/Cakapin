"use server";

import { revalidatePath } from "next/cache";
import { readSessionUid } from "../lib/session";
import { COSTUMES, MONTHLY_REWARD, MONTHLY_TARGET, SHOP, type ShopItem } from "../models/shop.model";
import { thisMonth } from "../repositories/user.repository";
import { tx } from "./lesson.action";

type Result = { error?: string };

export async function buyItem(item: ShopItem): Promise<Result> {
  const uid = await readSessionUid();
  if (!uid) return { error: "Silakan masuk lagi." };

  const res = await tx<Result>(uid, (u) => {
    if (item === "freeze") {
      if (u.streakFreezes >= SHOP.freeze.max) return { result: { error: "Batas bekukan streak tercapai." }, patch: null };
      if (u.gems < SHOP.freeze.cost) return { result: { error: "Permata tidak cukup." }, patch: null };
      return { result: {}, patch: { gems: u.gems - SHOP.freeze.cost, streakFreezes: u.streakFreezes + 1 } };
    }
    if (item === "hearts") {
      if (u.hearts >= 5) return { result: { error: "Nyawa sudah penuh." }, patch: null };
      if (u.gems < SHOP.hearts.cost) return { result: { error: "Permata tidak cukup." }, patch: null };
      return { result: {}, patch: { gems: u.gems - SHOP.hearts.cost, hearts: 5 } };
    }
    if (item === "xp2x") {
      if (u.gems < SHOP.xp2x.cost) return { result: { error: "Permata tidak cukup." }, patch: null };
      const base = Math.max(Date.now(), u.xpBoostUntil);
      return {
        result: {},
        patch: { gems: u.gems - SHOP.xp2x.cost, xpBoostUntil: base + SHOP.xp2x.minutes * 60_000 },
      };
    }
    return { result: { error: "Item tidak dikenal." }, patch: null };
  });
  revalidatePath("/", "layout");
  return res;
}

export async function buyCostume(costumeId: string): Promise<Result> {
  const uid = await readSessionUid();
  if (!uid) return { error: "Silakan masuk lagi." };
  const c = COSTUMES.find((x) => x.id === costumeId);
  if (!c) return { error: "Item modul tidak ditemukan." };

  const res = await tx<Result>(uid, (u) => {
    if (u.owned.includes(costumeId)) return { result: { error: "Modul sudah dimiliki." }, patch: null };
    if (u.gems < c.cost) return { result: { error: "Permata tidak cukup." }, patch: null };
    return {
      result: {},
      patch: { gems: u.gems - c.cost, owned: [...u.owned, costumeId], equipped: costumeId },
    };
  });
  revalidatePath("/", "layout");
  return res;
}

export async function equipCostume(costumeId: string | null): Promise<Result> {
  const uid = await readSessionUid();
  if (!uid) return { error: "Silakan masuk lagi." };

  const res = await tx<Result>(uid, (u) => {
    if (costumeId && !u.owned.includes(costumeId)) {
      return { result: { error: "Kamu belum memiliki modul ini." }, patch: null };
    }
    return { result: {}, patch: { equipped: costumeId } };
  });
  revalidatePath("/", "layout");
  return res;
}

export async function claimQuest(questId: string): Promise<Result> {
  const uid = await readSessionUid();
  if (!uid) return { error: "Silakan masuk lagi." };

  const res = await tx<Result>(uid, (u) => {
    const d = u.daily;
    if (d.claimed.includes(questId)) return { result: { error: "Hadiah sudah diklaim." }, patch: null };
    const reward = questId === "perfect" ? 15 : 10;
    return {
      result: {},
      patch: {
        gems: u.gems + reward,
        daily: { ...d, claimed: [...d.claimed, questId] },
      },
    };
  });
  revalidatePath("/", "layout");
  return res;
}

export async function claimMonthly(): Promise<Result> {
  const uid = await readSessionUid();
  if (!uid) return { error: "Silakan masuk lagi." };

  const res = await tx<Result>(uid, (u) => {
    const month = thisMonth();
    const days = u.goalDays.filter((d) => d.startsWith(month)).length;
    if (days < MONTHLY_TARGET) return { result: { error: "Tantangan belum selesai." }, patch: null };
    if (u.monthlyClaimed === month) return { result: { error: "Hadiah sudah diklaim." }, patch: null };
    return { result: {}, patch: { gems: u.gems + MONTHLY_REWARD, monthlyClaimed: month } };
  });
  revalidatePath("/", "layout");
  return res;
}
