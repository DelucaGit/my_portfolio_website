import caseStyles from "../ProjectCaseStudy.module.css";
import { merges, prHref, shortDate } from "./merges";
import styles from "./VariantThread.module.css";

export const name = "Tråden";

export function VariantThread() {
  const latest = merges.length - 1;

  return (
    <section className={caseStyles.part} aria-labelledby="build-log-heading">
      <div className={caseStyles.partTop}>
        <p className={caseStyles.label}>Bygget</p>
        <h2 id="build-log-heading" className={caseStyles.heading}>
          Så har det byggts
        </h2>
        <p className={caseStyles.support}>
          Varje rad är en ändring som har gått live. Den senaste står längst ner.
        </p>
      </div>

      <ol className={styles.thread}>
        {merges.map((merge, index) => (
          <li
            key={merge.number}
            className={`${styles.step} ${index === latest ? styles.latest : ""}`}
          >
            <time className={styles.date} dateTime={merge.mergedAt}>
              {shortDate(merge.mergedAt)}
            </time>
            <a
              href={prHref(merge.number)}
              className={`${styles.line} ${merge.fromTitle ? styles.fromTitle : ""}`}
            >
              {merge.line}
            </a>
            {index === latest && <span className={styles.now}>Senast</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
