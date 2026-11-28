import { render, screen, fireEvent} from "@testing-library/react"
import { describe, it, expect, vi } from "vitest"
import { LessonPlayer } from "@/app/lesson/[id]/player"
import type { Lesson } from "@/app/models/curriculum.model"

const mockLesson: Lesson = {
  id: "test-lesson",
  unitId: 1,
  title: "Pelajaran Tes",
  unitTitle: "Unit 1",
  color: "primary",
  questions: [
    {
      type: "choice",
      prompt: "Terjemahkan 'Hello'",
      options: ["Halo", "Selamat tinggal", "Terima kasih"],
      answer: "Halo",
    },
  ],
};

describe("LessonPlayer Component", () => {
  it("harus merender pertanyaan dan opsi jawaban", () => {
    render(<LessonPlayer lesson={mockLesson} hearts={5} />);
    expect(screen.getByText("Terjemahkan 'Hello'")).toBeInTheDocument();
    expect(screen.getByText("Halo")).toBeInTheDocument();
  });

  it("harus memvalidasi jawaban yang benar ketika opsi dipilih dan diperiksa", async () => {
    render(<LessonPlayer lesson={mockLesson} hearts={5} />);
    
    const optionBtn = screen.getByText("Halo");
    fireEvent.click(optionBtn);

    const checkBtn = screen.getByRole("button", { name: /periksa/i });
    fireEvent.click(checkBtn);

    expect(await screen.findByText(/luar biasa|benar/i)).toBeInTheDocument();
  });
});