import { describe, it, expect } from "vitest";
import { getLesson, isUnlocked, nextLesson } from "@/app/repositories/curriculum.repository";

describe("Curriculum Repository", () => {
    it("harus memuat pelajaran u1-l1 dengan tipe dan pertanyaan valid", () => {
        const lesson = getLesson("u1-l1");
        expect(lesson).toBeDefined();
        expect(lesson?.id).toBe("u1-l1");
        expect(lesson?.questions.length).toBeGreaterThan(0);
        expect(lesson?.questions[0]).toHaveProperty("prompt");
        expect(lesson?.questions[0]).toHaveProperty("answer");
    });

    it("harus membuka pelajaran pertama meskipun progress user kosong", () => {
         const unlocked = isUnlocked("u1-l1", []);
         expect(unlocked).toBe(true);
    });

    it("harus mengunci pelajaran u1-l2 jika u1-l1 belum selesai", () => {
        const unlocked = isUnlocked("u1-l2", []);
        expect(unlocked).toBe(false);
    });

    it("harus membuka pelajaran u1-l2 jika u1-l1 telah selesai", () => {
        const unlocked = isUnlocked("u1-l2", ["u1-l1"]);
        expect(unlocked).toBe(true);
    });

    it("harus mengembalikan pelajaran berikutnya secara berurutan", () => {
        const next = nextLesson(["u1-l1"]);
        expect(next?.id).toBe("u1-l2");
    });
});