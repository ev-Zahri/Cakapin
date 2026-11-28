// Model domain User & Daily Progress

export type Daily = {
  date: string;
  xp: number;
  lessons: number;
  perfect: number;
  claimed: string[];
};

export type UserDoc = {
  name: string;
  email: string;
  passwordHash: string;
  xp: number;
  gems: number;
  hearts: number;
  streak: number;
  streakFreezes: number;
  lastActiveDate: string | null;
  completed: string[];
  daily: Daily;
  createdAt: number;
  language: string;
  xpBoostUntil: number; // epoch ms; XP 2x aktif selama sekarang < nilai ini
  owned: string[]; // id modul/kostum yang dimiliki
  equipped: string | null;
  goalDays: string[]; // tanggal (YYYY-MM-DD) saat target harian tercapai
  monthlyClaimed: string; // "YYYY-MM" bulan yang hadiahnya sudah diklaim
  perfectTotal: number;
  dummy?: boolean;
};

export type User = Omit<UserDoc, "passwordHash"> & { id: string };
