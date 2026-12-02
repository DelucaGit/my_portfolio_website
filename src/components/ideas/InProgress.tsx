import SiteLink from "@/components/SiteLink";
import { site } from "@/data/site";
import { getProjectsInProgress } from "@/lib/projects";
import styles from "./InProgress.module.css";

export default function InProgress() {
  const projects = getProjectsInProgress();
  if (projects.length === 0) return null;
  const text = site.ideasPage.inProgress;

  return (
    <section className={styles.part} aria-labelledby="pagar-heading">
      <h2 id="pagar-heading" className={styles.heading}>
        {text.heading}
      </h2>
      <ul className={styles.list}>
        {projects.map((project) => {
          const latest = project.buildLog.at(-1);
          return (
            <li key={project.slug} className={styles.project}>
              <SiteLink href={project.caseHref} className={styles.name}>
                {project.name}
                <span aria-hidden="true">→</span>
              </SiteLink>
              <p className={styles.sentence}>{project.tagline}</p>
              {latest && (
                <p className={styles.latest}>
                  <span className={styles.latestLabel}>{text.latest}</span>
                  <time dateTime={latest.date.iso}>{latest.date.shown}</time>
                  <span className={styles.latestLine}>{latest.line}</span>
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
