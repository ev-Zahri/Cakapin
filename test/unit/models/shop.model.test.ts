import { describe, it, expect } from "vitest";
import { leagueFor, daysLeftInMonth } from "@/app/models/shop.model";

describe("Shop Model - League & Period Calculation", () => {
    it("harus menentukan liga perunggu untuk XP di bawah 100", () => {
        const league = leagueFor(50);
        expect(league.current.name).toBe("Liga Perunggu");
    });

    it("harus naik ke Liga Emas ketika XP mencapai 300", () => {
        const league = leagueFor(300);
        expect(league.current.name).toBe("Liga Emas");
        expect(league.next?.name).toBe("Liga Safir");
    });

    it("harus naik ke Liga Tertinggi (Berlian) pada XP 1500+", () => {
        const league = leagueFor(2000);
        expect(league.current.name).toBe("Liga Berlian");
        expect(league.next).toBeNull();
    });

    it("harus menghitung sisa hari dalam bulan secara valid (>= 0)", () => {
        const days = daysLeftInMonth("2026-05-15");
        expect(days).toBe(16);
    });
});