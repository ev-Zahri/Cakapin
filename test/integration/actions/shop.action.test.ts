import { describe, it, expect, vi } from "vitest";
import { buyItem } from "@/app/actions/shop.action";
import { readSessionUid } from "@/app/lib/session";
import { requireUser } from "@/app/repositories/user.repository";

vi.mock("@/app/lib/session", () => ({
    readSessionUid: vi.fn().mockResolvedValue("user_rich"),
}));

describe("Shop Server Action (buyItem)", () => {
    it("harus menolak pembelian jika permata tidak cukup", async () => {
        vi.mock("@/app/repositories/user.repository", () => ({
            requireUser: vi.fn().mockResolvedValue({ id: "user_poor", gems: 5, hearts: 1}), today: () => "2026-01-01",
        }));

        const result = await buyItem("refill");
        expect(result.ok).toBe(false);
        expect(result.error).toContain("Permata tidak cukup");
    });
});