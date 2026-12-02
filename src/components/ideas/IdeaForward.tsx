import SiteLink from "@/components/SiteLink";
import { site } from "@/data/site";
import type { IdeaForward as Forward } from "@/lib/ideas";
import shared from "@/styles/shared.module.css";
import styles from "./Ideas.module.css";
import forward from "./IdeaForward.module.css";

export default function IdeaForward({ to }: { to: Forward }) {
  const text = site.ideaForward;

  return (
    <article className={`${shared.wrap} ${styles.page}`}>
      <meta httpEquiv="refresh" content={`0; url=${to.href}`} />
      <header className={styles.header}>
        <p className={styles.label}>{text.eyebrow}</p>
        <h1 className={styles.heading}>{text.heading}</h1>
        <p className={styles.text}>{text.text}</p>
        <p className={forward.link}>
          <SiteLink href={to.href}>
            {to.name} <span aria-hidden="true">→</span>
          </SiteLink>
        </p>
      </header>
    </article>
  );
}
