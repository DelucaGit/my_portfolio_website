import type { Project } from "@/data/projects";
import { getBuildInputs } from "./build-inputs";

export type Merge = {
  number: number;
  mergedAt: string;
  line: string;
  fromTitle: boolean;
};

export type BuildLogFile = Record<string, Merge[]>;

export type BuildLogEntry = {
  line: string;
  fromTitle: boolean;
  href: string;
  date: { iso: string; shown: string };
};

const SHORT_MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "maj",
  "jun",
  "jul",
  "aug",
  "sep",
  "okt",
  "nov",
  "dec",
];

const stockholmDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Stockholm",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function mergeDate(mergedAt: string): BuildLogEntry["date"] {
  const iso = stockholmDate.format(new Date(mergedAt));
  const [, month, day] = iso.split("-").map(Number);
  return { iso, shown: `${day} ${SHORT_MONTHS[month - 1]}` };
}

export function getBuildLog(project: Project): BuildLogEntry[] {
  if (!project.buildLog) return [];
  const { repository } = project.buildLog;
  const merges = getBuildInputs().buildLog[repository] ?? [];
  return merges.map((merge) => ({
    line: merge.line,
    fromTitle: merge.fromTitle,
    href: `https://github.com/${repository}/pull/${merge.number}`,
    date: mergeDate(merge.mergedAt),
  }));
}
