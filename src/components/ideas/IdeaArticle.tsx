import SiteLink from "@/components/SiteLink";
import { site } from "@/data/site";
import type { IdeaPage } from "@/lib/ideas";
import shared from "@/styles/shared.module.css";
import styles from "./Ideas.module.css";

export default function IdeaArticle({ idea }: { idea: IdeaPage }) {
  const text = site.ideaPage;

  return (
    <article className={`${shared.wrap} ${styles.page}`}>
      <p className={styles.back}>
        <SiteLink href={text.back.href}>
          <span aria-hidden="true">←</span> {text.back.name}
        </SiteLink>
      </p>

      <header className={styles.header}>
        <p className={styles.label}>{text.eyebrow}</p>
        <h1 className={styles.heading}>{idea.name}</h1>
        <p className={styles.text}>{idea.sentence}</p>
      </header>

      <div className={styles.parts}>
        {idea.parts.map((part, index) => (
          <section
            key={part.heading}
            className={styles.part}
            aria-labelledby={`idea-part-${index}`}
          >
            <h2 id={`idea-part-${index}`} className={styles.partHeading}>
              {part.heading}
            </h2>
            <p className={styles.partText}>{part.text}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
