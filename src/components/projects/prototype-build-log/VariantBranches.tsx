import caseStyles from "../ProjectCaseStudy.module.css";
import { merges, monthOf, prHref, repo, shortDate, type Merge } from "./merges";
import styles from "./VariantBranches.module.css";

export const name = "Grenar";

function byMonth(list: Merge[]) {
  const groups: { month: string; merges: Merge[] }[] = [];
  for (const merge of list) {
    const month = monthOf(merge.mergedAt);
    const last = groups.at(-1);
    if (last?.month === month) last.merges.push(merge);
    else groups.push({ month, merges: [merge] });
  }
  return groups;
}

export function VariantBranches() {
  const latest = merges.at(-1)?.number;

  return (
    <section className={caseStyles.part} aria-labelledby="build-log-heading">
      <div className={caseStyles.partTop}>
        <p className={caseStyles.label}>{repo}</p>
        <h2 id="build-log-heading" className={caseStyles.heading}>
          Så har det byggts
        </h2>
        <p className={caseStyles.support}>
          {merges.length} ändringar har gått in i huvudgrenen. Varje gren är en
          pull request; den nedersta är den som ligger live nu.
        </p>
      </div>

      <div className={styles.graph}>
        {byMonth(merges).map((group) => (
          <section key={group.month} className={styles.month}>
            <h3 className={styles.monthName}>{group.month}</h3>
            <ol>
              {group.merges.map((merge) => (
                <li key={merge.number} className={styles.merge}>
                  <span className={styles.branch} aria-hidden="true" />
                  <a href={prHref(merge.number)} className={styles.pr}>
                    #{merge.number}
                  </a>
                  <span
                    className={`${styles.line} ${merge.fromTitle ? styles.fromTitle : ""}`}
                  >
                    {merge.line}
                  </span>
                  <time className={styles.date} dateTime={merge.mergedAt}>
                    {shortDate(merge.mergedAt)}
                  </time>
                </li>
              ))}
            </ol>
          </section>
        ))}

        <p className={styles.head}>
          <span className={styles.headName}>main</span>
          live sedan #{latest}
        </p>
      </div>
    </section>
  );
}
