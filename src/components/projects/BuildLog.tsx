import SiteLink from "@/components/SiteLink";
import type { BuildLogEntry } from "@/lib/projects";
import styles from "./BuildLog.module.css";

type BuildLogProps = {
  entries: BuildLogEntry[];
  latest: string;
};

export function BuildLog({ entries, latest }: BuildLogProps) {
  const lastIndex = entries.length - 1;

  return (
    <ol className={styles.thread}>
      {entries.map((entry, index) => {
        const isLatest = index === lastIndex;
        return (
          <li
            key={entry.href}
            className={`${styles.step} ${isLatest ? styles.latest : ""}`}
          >
            <time className={styles.date} dateTime={entry.date.iso}>
              {entry.date.shown}
            </time>
            <SiteLink
              href={entry.href}
              external
              className={`${styles.line} ${entry.fromTitle ? styles.fromTitle : ""}`}
            >
              {entry.line}
            </SiteLink>
            {isLatest && <span className={styles.now}>{latest}</span>}
          </li>
        );
      })}
    </ol>
  );
}
