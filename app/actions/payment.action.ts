"use server";

import { revalidatePath } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "../lib/firebase";
import { getSnapClient } from "../lib/midtrans";
import { readSessionUid } from "../lib/session";
import { GEM_PACKAGES } from "../lib/midtrans";
import type { UserDoc } from "../models/user.model";
import { users } from "../repositories/user.repository";

export type PaymentResult =
  | { ok: true; token: string; orderId: string; redirectUrl?: string }
  | { ok: false; error: string };

export async function createGemPayment(packageId: string): Promise<PaymentResult> {
  const uid = await readSessionUid();
  if (!uid) return { ok: false, error: "Silakan masuk lagi untuk melanjutkan pembelian." };

  const selected = GEM_PACKAGES[packageId];
  if (!selected) return { ok: false, error: "Paket permata tidak valid." };

  const snap = await users().doc(uid).get();
  if (!snap.exists) return { ok: false, error: "Pengguna tidak ditemukan." };
  const user = snap.data() as UserDoc;

  try {
    const snapClient = getSnapClient();
    const orderId = `CKP-GEM-${uid.slice(0, 6)}-${Date.now()}`;

    const parameter = {
      transaction_details: {
        order_id: orderId,
        gross_amount: selected.price,
      },
      customer_details: {
        first_name: user.name || "Siswa Cakapin",
        email: user.email,
      },
      item_details: [
        {
          id: selected.id,
          price: selected.price,
          quantity: 1,
          name: selected.name,
        },
      ],
      custom_field1: uid,
      custom_field2: String(selected.gems),
    };

    await db.collection("transactions").doc(orderId).set({
      orderId,
      grossAmount: selected.price,
      packageName: selected.name,
      gems: selected.gems,
      uid,
      userEmail: user.email,
      userName: user.name,
      transactionStatus: "pending",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const transaction = await snapClient.createTransaction(parameter);
    return {
      ok: true,
      token: transaction.token,
      orderId,
      redirectUrl: transaction.redirect_url,
    };
  } catch (err) {
    console.error("Gagal membuat transaksi Midtrans:", err);
    return { ok: false, error: (err as Error).message || "Gagal menginisiasi pembayaran Midtrans." };
  }
}

export type VerifyPaymentResult =
  | { ok: true; gemsAdded: number; message: string }
  | { ok: false; error: string; pending?: boolean };

export async function verifyAndSettlePayment(orderId: string): Promise<VerifyPaymentResult> {
  const uid = await readSessionUid();
  if (!uid) return { ok: false, error: "Sesi telah berakhir, silakan masuk lagi." };

  try {
    const snapClient = getSnapClient();
    const statusResponse = await snapClient.transaction.notification({
      order_id: orderId,
    }).catch(async () => {
      const serverKey = process.env.MIDTRANS_SERVER_KEY || "";
      const isProduction = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";
      const baseUrl = isProduction
        ? "https://api.midtrans.com/v2"
        : "https://api.sandbox.midtrans.com/v2";

      const res = await fetch(`${baseUrl}/${orderId}/status`, {
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Basic ${Buffer.from(serverKey + ":").toString("base64")}`,
        },
        cache: "no-store",
      });
      return await res.json();
    });

    const {
      transaction_status,
      fraud_status,
      gross_amount,
      custom_field1: targetUid,
      custom_field2: gemsAmountStr,
    } = statusResponse;

    const isSuccess =
      transaction_status === "settlement" ||
      (transaction_status === "capture" && fraud_status === "accept");

    if (!isSuccess) {
      if (transaction_status === "pending") {
        return { ok: false, pending: true, error: "Pembayaran masih menunggu konfirmasi." };
      }
      return { ok: false, error: `Status pembayaran: ${transaction_status || "belum selesai"}` };
    }

    const userToCredit = targetUid || uid;
    const txRef = db.collection("transactions").doc(orderId);
    const txSnap = await txRef.get();

    if (txSnap.exists && txSnap.data()?.status === "settlement") {
      return { ok: true, gemsAdded: 0, message: "Transaksi ini sudah pernah diproses sebelumnya." };
    }

    const gemsToAdd = Number(gemsAmountStr) || 0;

    await txRef.set(
      {
        orderId,
        grossAmount: gross_amount,
        transactionStatus: "settlement",
        fraudStatus: fraud_status || null,
        uid: userToCredit,
        gems: gemsToAdd,
        paymentType: statusResponse.payment_type || "simulator",
        updatedAt: FieldValue.serverTimestamp(),
        createdAt: txSnap.exists ? txSnap.data()?.createdAt : FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    if (gemsToAdd > 0) {
      await users().doc(userToCredit).update({
        gems: FieldValue.increment(gemsToAdd),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    revalidatePath("/", "layout");
    return { ok: true, gemsAdded: gemsToAdd, message: `Berhasil menambahkan ${gemsToAdd} permata!` };
  } catch (err) {
    console.error("Gagal memverifikasi transaksi Midtrans:", err);
    return { ok: false, error: (err as Error).message || "Gagal memverifikasi status pembayaran." };
  }
}
