import { describe, it, expect } from "vitest";
import { getLesson, isUnlocked, nextLesson } from "@/app/repositories/curriculum.repository";

describe("Curriculum Repository", () => {
    it("harus memuat pelajaran salam-1 dengan tipe dan pertanyaan valid", () => {
        const lesson = getLesson("salam-1");
        expect(lesson).toBeDefined();
        expect(lesson?.id).toBe("salam-1");
        expect(lesson?.questions.length).toBeGreaterThan(0);
        expect(lesson?.questions[0]).toHaveProperty("prompt");
        expect(lesson?.questions[0]).toHaveProperty("answer");
    });

    it("harus membuka pelajaran pertama meskipun progress user kosong", () => {
         const unlocked = isUnlocked("salam-1", {});
         expect(unlocked).toBe(true);
    });

    it("harus mengunci pelajaran salam-2 jika salam-1 belum selesai", () => {
        const unlocked = isUnlocked("salam-2", { "salam-1": true});
        expect(unlocked).toBe(false);
    });

    it("harus mengembalika pelajaran berikutnya secara berurutan", () => {
        const next = nextLesson("salam-1");
        expect(next?.id).toBe("salam-2");
    });
});