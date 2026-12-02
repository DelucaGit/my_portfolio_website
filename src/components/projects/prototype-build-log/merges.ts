export type Merge = {
  number: number;
  mergedAt: string;
  line: string;
  fromTitle: boolean;
};

export const repo = "DelucaGit/tvattstugan";

export const merges: Merge[] = [
  { number: 1, mergedAt: "2026-10-03", line: "Sidan finns: en tom kalender med veckans dagar", fromTitle: false },
  { number: 3, mergedAt: "2026-10-05", line: "Grannar kan logga in med en länk i mejlen, utan lösenord", fromTitle: false },
  { number: 4, mergedAt: "2026-10-09", line: "Boka ett pass i tvättstugan med ett klick", fromTitle: false },
  { number: 7, mergedAt: "2026-10-14", line: "Avboka ett pass, så att någon annan kan ta det", fromTitle: false },
  { number: 8, mergedAt: "2026-10-21", line: "Set up Playwright tests for the booking flow", fromTitle: true },
  { number: 11, mergedAt: "2026-10-30", line: "Varje lägenhet kan ha högst två pass i veckan", fromTitle: false },
  { number: 12, mergedAt: "2026-11-06", line: "Påminnelse i mejlen kvällen före ditt pass", fromTitle: false },
  { number: 15, mergedAt: "2026-11-13", line: "Kalendern fungerar med tummen på mobilen", fromTitle: false },
  { number: 16, mergedAt: "2026-11-19", line: "Styrelsen ser vilka pass som aldrig används", fromTitle: false },
  { number: 19, mergedAt: "2026-11-25", line: "Två tvättstugor i samma förening, var för sig", fromTitle: false },
  { number: 21, mergedAt: "2026-11-28", line: "Sidan finns på engelska för grannar som inte läser svenska", fromTitle: false },
  { number: 23, mergedAt: "2026-12-01", line: "Ett ledigt pass dyker upp direkt när någon avbokar", fromTitle: false },
];

const months = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const monthNames = ["Januari", "Februari", "Mars", "April", "Maj", "Juni", "Juli", "Augusti", "September", "Oktober", "November", "December"];

export function dayAndMonth(iso: string) {
  const [, month, day] = iso.split("-").map(Number);
  return { day, month: months[month - 1] };
}

export function shortDate(iso: string) {
  const { day, month } = dayAndMonth(iso);
  return `${day} ${month}`;
}

export function monthOf(iso: string) {
  const [year, month] = iso.split("-").map(Number);
  return `${monthNames[month - 1]} ${year}`;
}

export function prHref(number: number) {
  return `https://github.com/${repo}/pull/${number}`;
}
