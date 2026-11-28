import { describe, it, expect, vi, beforeEach } from "vitest";
import { finishLesson } from "@/app/actions/lesson.action";

vi.mock("@/app/lib/session", () => ({
    readSessionUid: vi.fn().mockResolvedValue("user_test_123"),
}));

const mockUserDoc = {
  id: "user_test_123",
  hearts: 5,
  gems: 100,
  xp: 50,
  streak: 1,
  lastActiveDate: "2026-01-01",
  xpBoostUntil: 0,
  progress: {},
  daily: { "2026-01-02": { xp: 0, lessons: 0 } },
};

vi.mock("@/app/lib/firebase", () => ({
    db: {
        runTransaction: vi.fn(async (callback) => {
            return callback({
                get: vi.fn().mockResolvedValue({
                    exists: true,
                    data: () => ({ ...mockUserDoc }),
                }),
                update: vi.fn(),
            });
        }),
    },
}));

describe("Lesson Server Action (finishLesson)", () => {
    it("harus memberikan poin XP dan Permata ketika lulus sesi sempurna (0 kesalahan)", async () => {
        const result = await finishLesson("salam-1", 0);
        expect(result.ok).toBe(true);
        if(result.ok){
            expect(result.perfect).toBe(true);
            expect(result.gems).toBe(15);
            expect(result.xp).toBeGreaterThan(0);
        }
    });

    it("harus mengurangi nyawa dan tidak memberikan XP bila kesalahan melebihi nyawa", async () => {
        const result = await finishLesson("salam-1", 5);
        expect(result.ok).toBe(true);
        if(result.ok){
            expect(result.xp).toBe(0);
            expect(result.gems).toBe(0);
        }
    });
})
