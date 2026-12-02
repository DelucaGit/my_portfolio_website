import SiteLink from "@/components/SiteLink";
import { site } from "@/data/site";
import { getIdeas } from "@/lib/ideas";
import shared from "@/styles/shared.module.css";
import styles from "./Ideas.module.css";
import InProgress from "./InProgress";

export default function IdeasList() {
  const text = site.ideasPage;

  return (
    <div className={`${shared.wrap} ${styles.page}`}>
      <p className={styles.back}>
        <SiteLink href="/">
          <span aria-hidden="true">←</span> {text.back}
        </SiteLink>
      </p>

      <header className={styles.header}>
        <p className={styles.label}>{text.eyebrow}</p>
        <h1 id="ideer-heading" className={styles.heading}>
          {text.heading}
        </h1>
        <p className={styles.text}>{text.text}</p>
      </header>

      <InProgress />

      <ol className={styles.list} aria-labelledby="ideer-heading">
        {getIdeas().map((idea) => (
          <li key={idea.slug}>
            <div className={styles.idea}>
              <SiteLink href={idea.href} className={styles.ideaName}>
                {idea.name}
                <span aria-hidden="true">→</span>
              </SiteLink>
              <p className={styles.ideaSentence}>{idea.sentence}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
