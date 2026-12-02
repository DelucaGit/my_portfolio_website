"use client";

import { useId, useState } from "react";
import caseStyles from "../ProjectCaseStudy.module.css";
import { dayAndMonth, merges, prHref, shortDate, type Merge } from "./merges";
import styles from "./VariantJournal.module.css";

export const name = "Dagboken";

const SHOWN = 4;

function Entry({ merge }: { merge: Merge }) {
  const { day, month } = dayAndMonth(merge.mergedAt);
  return (
    <li className={styles.entry}>
      <time className={styles.date} dateTime={merge.mergedAt}>
        <span className={styles.day}>{day}</span>
        <span className={styles.month}>{month}</span>
      </time>
      <a
        href={prHref(merge.number)}
        className={`${styles.line} ${merge.fromTitle ? styles.fromTitle : ""}`}
      >
        {merge.line}
      </a>
    </li>
  );
}

export function VariantJournal() {
  const [open, setOpen] = useState(false);
  const olderId = useId();
  const older = merges.slice(0, -SHOWN);
  const recent = merges.slice(-SHOWN);
  const latest = merges.at(-1);

  return (
    <section className={caseStyles.part} aria-labelledby="build-log-heading">
      <div className={caseStyles.partTop}>
        <p className={caseStyles.label}>Bygget pågår</p>
        <h2 id="build-log-heading" className={caseStyles.heading}>
          Så har det byggts
        </h2>
      </div>

      <div className={styles.journal}>
        {older.length > 0 && (
          <>
            <button
              type="button"
              className={styles.toggle}
              aria-expanded={open}
              aria-controls={olderId}
              onClick={() => setOpen((was) => !was)}
            >
              <span aria-hidden="true" className={styles.chevron}>
                ↑
              </span>
              {open
                ? "Dölj de tidigare ändringarna"
                : `Visa ${older.length} tidigare ändringar`}
            </button>
            <div
              id={olderId}
              className={styles.older}
              data-open={open || undefined}
              inert={!open}
            >
              <ol className={styles.list}>
                {older.map((merge) => (
                  <Entry key={merge.number} merge={merge} />
                ))}
              </ol>
            </div>
          </>
        )}

        <ol className={styles.list}>
          {recent.map((merge) => (
            <Entry key={merge.number} merge={merge} />
          ))}
        </ol>

        {latest && (
          <p className={styles.status}>
            <i aria-hidden="true" />
            Pågår · senaste ändringen {shortDate(latest.mergedAt)}
          </p>
        )}
      </div>
    </section>
  );
}
