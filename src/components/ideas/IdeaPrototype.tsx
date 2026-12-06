import SiteLink from "@/components/SiteLink";
import { site } from "@/data/site";
import type { IdeaPrototypePage } from "@/lib/ideas";
import shared from "@/styles/shared.module.css";
import styles from "./Ideas.module.css";
import { prototypes } from "./prototypes";

/** The page around an idea's prototype: the way back, a heading, the prototype. */
export default function IdeaPrototype({
  prototype,
}: {
  prototype: IdeaPrototypePage;
}) {
  const text = site.ideaPrototypePage;
  const Prototype = prototypes[prototype.slug];
  if (!Prototype) {
    throw new Error(
      `The idea "${prototype.slug}" has a prototype in the data, but none is listed in src/components/ideas/prototypes.tsx.`,
    );
  }

  return (
    <article className={`${shared.wrap} ${styles.page}`}>
      <p className={styles.back}>
        <SiteLink href={prototype.ideaHref}>
          <span aria-hidden="true">←</span> {text.back}
        </SiteLink>
      </p>

      <header className={styles.header}>
        <p className={styles.label}>{text.eyebrow}</p>
        <h1 className={styles.heading}>{prototype.name}</h1>
        <p className={styles.text}>{prototype.text}</p>
      </header>

      <Prototype />
    </article>
  );
}
