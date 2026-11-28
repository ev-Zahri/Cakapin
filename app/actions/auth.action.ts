"use server";

import { redirect } from "next/navigation";
import { createSession, destroySession, hashPassword, verifyPassword } from "../lib/session";
import { newUserDoc, userIdFromEmail, users } from "../repositories/user.repository";
import type { UserDoc } from "../models/user.model";

export type FormState = { error?: string } | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LANGS = ["en"];

export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const language = String(formData.get("language") ?? "en");

  if (name.length < 2) return { error: "Nama minimal 2 karakter." };
  if (!EMAIL_RE.test(email)) return { error: "Format email tidak valid." };
  if (password.length < 8) return { error: "Kata sandi minimal 8 karakter." };
  if (!LANGS.includes(language)) return { error: "Bahasa belum tersedia." };
  if (formData.get("terms") !== "on") return { error: "Setujui Ketentuan Layanan dan Kebijakan Privasi." };

  const uid = userIdFromEmail(email);
  try {
    await users().doc(uid).create(newUserDoc(name, email, await hashPassword(password), language));
    await createSession(uid);
  } catch (e) {
    console.error("Signup Server Action Error:", e);
    if ((e as { code?: number }).code === 6) return { error: "Email sudah terdaftar. Silakan masuk." };
    return { error: (e as Error).message || "Gagal mendaftarkan akun." };
  }
  redirect("/learn");
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const remember = formData.get("remember") === "on";
    const invalid = { error: "Email atau kata sandi salah." };

    if (!EMAIL_RE.test(email) || !password) return invalid;
    const uid = userIdFromEmail(email);
    const snap = await users().doc(uid).get();
    if (!snap.exists) return invalid;
    if (!(await verifyPassword(password, (snap.data() as UserDoc).passwordHash))) return invalid;

    await createSession(uid, remember);
  } catch (err) {
    console.error("Login Server Action Error:", err);
    return { error: (err as Error).message || "Terjadi kesalahan server saat masuk." };
  }
  redirect("/learn");
}

export async function logout() {
  await destroySession();
  redirect("/auth/login");
}
