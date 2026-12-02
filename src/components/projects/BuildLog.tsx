"use client";

import { useId, useState } from "react";
import SiteLink from "@/components/SiteLink";
import type { BuildLogEntry } from "@/lib/projects";
import shared from "@/styles/shared.module.css";
import styles from "./BuildLog.module.css";

const SHOWN_AT_A_TIME = 10;

const SHOW_EVERYTHING_WITHOUT_JAVASCRIPT = `
  [data-build-log] [data-older] { display: grid !important; }
  [data-build-log-more] { display: none !important; }
`;

type BuildLogProps = {
  entries: BuildLogEntry[];
  latest: string;
  showOlder: string;
};

export function BuildLog({ entries, latest, showOlder }: BuildLogProps) {
  const listId = useId();
  const [shown, setShown] = useState(SHOWN_AT_A_TIME);
  const hidden = Math.max(0, entries.length - shown);
  const nextBatch = Math.min(SHOWN_AT_A_TIME, hidden);
  const lastIndex = entries.length - 1;

  return (
    <div data-build-log="">
      {hidden > 0 && (
        <>
          <noscript>
            <style>{SHOW_EVERYTHING_WITHOUT_JAVASCRIPT}</style>
          </noscript>
          <button
            type="button"
            data-build-log-more=""
            aria-controls={listId}
            className={`${shared.pill} ${shared.pillLine} ${styles.more}`}
            onClick={() => setShown(shown + SHOWN_AT_A_TIME)}
          >
            {showOlder.replace("{count}", String(nextBatch))}
          </button>
        </>
      )}
      <ol id={listId} className={styles.thread}>
        {entries.map((entry, index) => {
          const isLatest = index === lastIndex;
          const isOlder = index < hidden;
          return (
            <li
              key={entry.href}
              data-older={isOlder ? "" : undefined}
              className={`${styles.step} ${isLatest ? styles.latest : ""} ${isOlder ? styles.older : ""}`}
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
    </div>
  );
}
