// ============================================================================
// MALAYSIA PUBLIC HOLIDAYS 2027
// Source: Cabinet, Constitution & Inter-Governmental Relations Division (BKPP),
// Prime Minister's Department — as circulated by FMM (GI/15/2026, 27 Aug 2026).
// Dates marked `tentative` depend on moon sighting and may still change.
// "national" = observed nationwide; "state" = Klang Valley (KL / Putrajaya /
// Selangor) holidays most corporate calendars also mark.
// ============================================================================

export interface PublicHoliday {
  date: string; // YYYY-MM-DD
  nameMs: string;
  nameEn: string;
  scope: "national" | "state";
  tentative?: boolean;
}

export const MY_HOLIDAYS: PublicHoliday[] = [
  { date: "2027-01-01", nameMs: "Tahun Baharu", nameEn: "New Year's Day", scope: "state" },
  { date: "2027-01-22", nameMs: "Thaipusam", nameEn: "Thaipusam", scope: "state" },
  { date: "2027-02-01", nameMs: "Hari Wilayah Persekutuan", nameEn: "Federal Territory Day", scope: "state" },
  { date: "2027-02-06", nameMs: "Tahun Baharu Cina", nameEn: "Chinese New Year", scope: "national" },
  { date: "2027-02-07", nameMs: "Tahun Baharu Cina (Hari Kedua)", nameEn: "Chinese New Year (Day 2)", scope: "national" },
  { date: "2027-02-24", nameMs: "Nuzul Al-Quran", nameEn: "Nuzul Al-Quran", scope: "state" },
  { date: "2027-03-10", nameMs: "Hari Raya Aidilfitri", nameEn: "Hari Raya Aidilfitri", scope: "national", tentative: true },
  { date: "2027-03-11", nameMs: "Hari Raya Aidilfitri (Hari Kedua)", nameEn: "Hari Raya Aidilfitri (Day 2)", scope: "national", tentative: true },
  { date: "2027-05-01", nameMs: "Hari Pekerja", nameEn: "Labour Day", scope: "national" },
  { date: "2027-05-17", nameMs: "Hari Raya Haji", nameEn: "Hari Raya Haji", scope: "national", tentative: true },
  { date: "2027-05-20", nameMs: "Hari Wesak", nameEn: "Wesak Day", scope: "national" },
  { date: "2027-06-06", nameMs: "Awal Muharram", nameEn: "Awal Muharram", scope: "national" },
  { date: "2027-06-07", nameMs: "Hari Keputeraan YDP Agong", nameEn: "Agong's Birthday", scope: "national" },
  { date: "2027-08-15", nameMs: "Maulidur Rasul", nameEn: "Prophet Muhammad's Birthday", scope: "national" },
  { date: "2027-08-31", nameMs: "Hari Kebangsaan", nameEn: "National Day", scope: "national" },
  { date: "2027-09-16", nameMs: "Hari Malaysia", nameEn: "Malaysia Day", scope: "national" },
  { date: "2027-10-28", nameMs: "Deepavali", nameEn: "Deepavali", scope: "national", tentative: true },
  { date: "2027-12-11", nameMs: "Hari Keputeraan Sultan Selangor", nameEn: "Sultan of Selangor's Birthday", scope: "state" },
  { date: "2027-12-25", nameMs: "Hari Krismas", nameEn: "Christmas Day", scope: "national" },
];

export const MONTH_NAMES_MS = [
  "Januari", "Februari", "Mac", "April", "Mei", "Jun",
  "Julai", "Ogos", "September", "Oktober", "November", "Disember",
];

export const MONTH_NAMES_EN = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Monday-first weekday labels (Isnin … Ahad) */
export const WEEKDAYS_MS = ["Isn", "Sel", "Rab", "Kha", "Jum", "Sab", "Ahd"];

const pad = (n: number) => String(n).padStart(2, "0");

export const holidaysInMonth = (year: number, month: number) =>
  MY_HOLIDAYS.filter((h) => h.date.startsWith(`${year}-${pad(month + 1)}-`));

export const holidayOn = (year: number, month: number, day: number) =>
  MY_HOLIDAYS.find((h) => h.date === `${year}-${pad(month + 1)}-${pad(day)}`);

export interface CalendarCell {
  day: number;
  inMonth: boolean;
  weekday: number; // 0 = Monday … 6 = Sunday
}

/** 6×7 Monday-first grid for a month, padded with the neighbouring months' days. */
export const buildMonthGrid = (year: number, month: number): CalendarCell[] => {
  const first = new Date(Date.UTC(year, month, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const daysInPrev = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const weeks = Math.ceil((lead + daysInMonth) / 7);

  return Array.from({ length: weeks * 7 }, (_, i) => {
    const offset = i - lead;
    if (offset < 0) return { day: daysInPrev + offset + 1, inMonth: false, weekday: i % 7 };
    if (offset >= daysInMonth) return { day: offset - daysInMonth + 1, inMonth: false, weekday: i % 7 };
    return { day: offset + 1, inMonth: true, weekday: i % 7 };
  });
};
