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
        {idea.prototype && (
          <p className={styles.prototype}>
            <SiteLink href={idea.prototype.href} className={shared.go}>
              {text.prototype} <span aria-hidden="true">→</span>
            </SiteLink>
            <span className={styles.prototypeText}>{idea.prototype.text}</span>
          </p>
        )}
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
            {part.steps && (
              <figure
                className={styles.steps}
                aria-labelledby={`idea-steps-${index}`}
              >
                <figcaption
                  id={`idea-steps-${index}`}
                  className={styles.stepsCaption}
                >
                  {part.steps.caption}
                </figcaption>
                <ol className={styles.stepsList} role="list">
                  {part.steps.steps.map((step, number) => (
                    <li key={step.name} className={styles.step}>
                      <span className={styles.stepNumber} aria-hidden="true">
                        {String(number + 1).padStart(2, "0")}
                      </span>
                      <strong className={styles.stepName}>{step.name}</strong>
                      <span className={styles.stepText}>{step.text}</span>
                    </li>
                  ))}
                </ol>
                {part.steps.exception && (
                  <p className={styles.stepsException}>
                    <strong className={styles.stepName}>
                      {part.steps.exception.name}
                    </strong>
                    <span className={styles.stepText}>
                      {part.steps.exception.text}
                    </span>
                  </p>
                )}
              </figure>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}
