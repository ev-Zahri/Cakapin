import { describe, it, expect } from "vitest";
import { leagueFor, daysLeftInMonth } from "@/app/models/shop.model";

describe("Shop Model - League & Period Calculation", () => {
    it("harus menentukan liga perunggu untuk XP di bawah 300", () => {
        const league = leagueFor(150);
        expect(league.name).toBe("Liga Perunggu");
        expect(league.rank).toBe(1);
    });

    it("harus naik ke Liga Perak ketika XP mencapai 300", () => {
        const league = leagueFor(300);
        expect(league.name).toBe("Liga Perak");
        expect(league.rank).toBe(2);
    });

    it("harus naik ke Liga Tertinggi (Berlian) pada XP 2500+", () => {
        const league = leagueFor(3000);
        expect(league.name).toBe("Liga Berlian");
        expect(league.rank).toBe(5);
    });

    it("harus menghitung sisa hari dalam bulan secara valid (>= 0)", () => {
        const days = daysLeftInMonth();
        expect(days).toBeGreaterThanOrEqual(0);
        expect(days).toBeLessThanOrEqual(31);
    });
});