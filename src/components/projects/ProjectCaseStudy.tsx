import SiteLink from "@/components/SiteLink";
import { ArrowOut } from "@/components/ui/ArrowOut";
import { BrowserWindow } from "@/components/ui/BrowserWindow";
import { PaintedScene } from "@/components/ui/Painting";
import { site } from "@/data/site";
import { mailHref } from "@/lib/contact";
import type { CasePage, CaseSection } from "@/lib/projects";
import shared from "@/styles/shared.module.css";
import { BuildLog } from "./BuildLog";
import styles from "./ProjectCaseStudy.module.css";
import { NewProjectLandscape, NewProjectMark } from "./NewProject";
import VisitSiteLink from "./VisitSiteLink";

type ProjectCaseStudyProps = {
  /** The whole page, from `getCasePage` */
  casePage: CasePage;
};

/** Small mono label and a heading: the start of every part of the page. */
function PartHeading({
  label,
  heading,
  support,
  id,
}: {
  label: string;
  heading: string;
  support?: string;
  id?: string;
}) {
  return (
    <div className={styles.partTop}>
      <p className={styles.label}>{label}</p>
      <h2 id={id} className={styles.heading}>
        {heading}
      </h2>
      {support && <p className={styles.support}>{support}</p>}
    </div>
  );
}

/** One part of the page, drawn by its kind. */
function Section({ section, host }: { section: CaseSection; host: string }) {
  switch (section.kind) {
    case "stack":
      return (
        <section className={styles.stack} aria-labelledby="stack-heading">
          <div>
            <p className={styles.label}>{section.label}</p>
            <h2 id="stack-heading" className={styles.stackHeading}>
              {section.heading}
            </h2>
          </div>
          <ul className={styles.pills}>
            {section.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      );

    case "duo":
      return (
        <section className={styles.part} aria-labelledby="duo-heading">
          <PartHeading
            id="duo-heading"
            label={section.label}
            heading={section.heading}
          />
          <div className={styles.duo}>
            {section.challenge && (
              <div className={styles.duoCard}>
                <h3 className={styles.duoTitle}>{section.challenge.title}</h3>
                <ul className={styles.bullets}>
                  {section.challenge.points.map((paragraph) => (
                    <li key={paragraph}>{paragraph}</li>
                  ))}
                </ul>
              </div>
            )}
            {section.solution && (
              <div className={`${styles.duoCard} ${styles.duoSolution}`}>
                <h3 className={styles.duoTitle}>{section.solution.title}</h3>
                <ul className={styles.bullets}>
                  {section.solution.points.map((paragraph) => (
                    <li key={paragraph}>{paragraph}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      );

    case "results":
      return (
        <section className={styles.part} aria-labelledby="results-heading">
          <PartHeading
            id="results-heading"
            label={section.label}
            heading={section.heading}
          />
          <div className={styles.results}>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>
      );

    // A few big numbers in one card, each with a line that says what it counts.
    case "numbers":
      return (
        <section className={styles.numbers} aria-labelledby="numbers-heading">
          <div>
            <p className={styles.label}>{section.label}</p>
            <h2 id="numbers-heading" className={styles.stackHeading}>
              {section.heading}
            </h2>
          </div>
          <ul className={styles.numberList}>
            {section.items.map((item) => (
              <li key={item.label}>
                <strong className={styles.numberValue}>{item.value}</strong>{" "}
                <span className={styles.numberLabel}>{item.label}</span>
              </li>
            ))}
          </ul>
        </section>
      );

    // The parts of the system as boxes: side by side, or stacked on a phone.
    case "flow":
      return (
        <section className={styles.part} aria-labelledby="flow-heading">
          <PartHeading
            id="flow-heading"
            label={section.label}
            heading={section.heading}
            support={section.support}
          />
          <ol className={styles.flow}>
            {section.steps.map((step) => (
              <li key={step.name} className={styles.flowStep}>
                <h3 className={styles.duoTitle}>{step.name}</h3>
                <p className={styles.flowText}>{step.text}</p>
                <p className={styles.label}>{step.builtWith}</p>
              </li>
            ))}
          </ol>
          {section.link && (
            <p className={styles.flowLink}>
              <SiteLink
                href={section.link.href}
                external
                className={`${shared.pill} ${shared.pillLine}`}
              >
                {section.link.name}
                <ArrowOut />
              </SiteLink>
            </p>
          )}
        </section>
      );

    case "roles":
      return (
        <section className={styles.part} aria-labelledby="roles-heading">
          <PartHeading
            id="roles-heading"
            label={section.label}
            heading={section.heading}
            support={section.support}
          />
          {/* tabIndex: on a narrow screen the table scrolls sideways, also with the keyboard */}
          <div className={styles.roles} tabIndex={0}>
            <table className={styles.rolesTable} aria-labelledby="roles-heading">
              <thead>
                <tr>
                  <th scope="col">{section.action}</th>
                  {section.roles.map((role) => (
                    <th key={role} scope="col">
                      {role}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {section.rows.map((row) => (
                  <tr key={row.action}>
                    <th scope="row">{row.action}</th>
                    {row.cells.map((cell, index) => (
                      <td
                        key={section.roles[index]}
                        className={cell ? undefined : styles.rolesNo}
                      >
                        {cell || section.no}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {section.note && <p className={styles.rolesNote}>{section.note}</p>}
        </section>
      );

    case "video": {
      const controls = section.video.controls !== false;
      return (
        <section className={styles.part} aria-labelledby="video-heading">
          <PartHeading
            id="video-heading"
            label={section.label}
            heading={section.heading}
            support={section.support}
          />
          <BrowserWindow title={host}>
            <video
              className={
                controls ? styles.video : `${styles.video} ${styles.still}`
              }
              src={section.video.src}
              poster={section.video.poster}
              aria-label={section.video.alt}
              controls={controls}
              disablePictureInPicture={!controls}
              disableRemotePlayback={!controls}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
            />
          </BrowserWindow>
        </section>
      );
    }

    // A picture next to a short text. `flip` puts the text first on wide screens.
    case "row":
      return (
        <section
          className={`${styles.row} ${section.flip ? styles.rowFlip : ""}`}
        >
          <div className={styles.rowText}>
            <p className={styles.label}>{section.label}</p>
            <h2 className={styles.rowHeading}>{section.heading}</h2>
            <p className={styles.support}>{section.support}</p>
          </div>
          <figure className={styles.frame}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={section.picture.src} alt={section.picture.alt} />
          </figure>
        </section>
      );

    case "phones":
      return (
        <section className={styles.part} aria-labelledby="mobile-heading">
          <PartHeading
            id="mobile-heading"
            label={section.label}
            heading={section.heading}
            support={section.support}
          />
          <div className={styles.phones} tabIndex={0}>
            <ul className={styles.phoneList}>
              {section.pictures.map((image) => (
                <li key={image.src} className={styles.phone}>
                  <div className={styles.phoneNotch} aria-hidden="true" />
                  <div className={styles.phoneScreen}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.src} alt={image.alt} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      );

    case "fullPage":
      return (
        <section className={styles.part} aria-labelledby="fullpage-heading">
          <PartHeading
            id="fullpage-heading"
            label={section.label}
            heading={section.heading}
            support={section.support}
          />
          <BrowserWindow title={host}>
            {/* data-lenis-prevent: the wheel scrolls the picture, not the page */}
            <div className={styles.fullPage} tabIndex={0} data-lenis-prevent>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={section.picture.src} alt={section.picture.alt} />
            </div>
          </BrowserWindow>
        </section>
      );

    case "gallery":
      return (
        <section className={styles.part} aria-labelledby="gallery-heading">
          <PartHeading
            id="gallery-heading"
            label={section.label}
            heading={section.heading}
            support={section.support}
          />
          <ul className={styles.gallery}>
            {section.pictures.map((image) => (
              <li key={image.src}>
                <figure className={styles.frame}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.src} alt={image.alt} />
                </figure>
              </li>
            ))}
          </ul>
        </section>
      );

    case "buildLog":
      return (
        <section className={styles.part} aria-labelledby="build-log-heading">
          <PartHeading
            id="build-log-heading"
            label={section.label}
            heading={section.heading}
            support={section.support}
          />
          <BuildLog
            entries={section.entries}
            latest={section.latest}
            showOlder={section.showOlder}
          />
        </section>
      );
  }
}

/**
 * A project's own page (/projects/<slug>): what it is, a first picture in a
 * browser window on a painted landscape, then the parts the project layer
 * gives (see `getCasePage`), and the way on to the neighbouring projects.
 */
export function ProjectCaseStudy({ casePage }: ProjectCaseStudyProps) {
  const { project: view, summary, prev, next } = casePage;
  const text = site.projectPage;
  const buttons = site.projects.buttons;
  const { host } = view;

  return (
    <article className={`${shared.wrap} ${styles.page}`}>
      <p className={styles.back}>
        <SiteLink href={text.back.href}>
          <span aria-hidden="true">←</span> {text.back.name}
        </SiteLink>
      </p>

      <header className={styles.top}>
        <div className={styles.intro}>
          <p className={styles.label}>{casePage.facts}</p>
          <h1 className={styles.name}>{view.name}</h1>
          {view.isNew && <NewProjectMark />}
          <p className={styles.tagline}>{view.tagline}</p>
          {summary && <p className={styles.summary}>{summary}</p>}
        </div>

        {(view.site.state !== "none" || view.githubUrl) && (
          <p className={styles.actions}>
            <VisitSiteLink name={view.name} siteState={view.site} />
            {view.githubUrl && (
              <SiteLink
                href={view.githubUrl}
                external
                className={`${shared.pill} ${shared.pillLine}`}
                aria-label={`${buttons.code}: ${view.name}`}
              >
                {buttons.code}
                <ArrowOut />
              </SiteLink>
            )}
          </p>
        )}
      </header>

      {casePage.hero ? (
        <figure className={styles.hero}>
          <PaintedScene
            palette={view.landscape}
            rounded
            className={styles.stage}
          >
            <BrowserWindow title={host}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={casePage.hero.src}
                alt={casePage.hero.alt}
                className={styles.heroImage}
              />
            </BrowserWindow>
          </PaintedScene>
          <figcaption className={styles.caption} aria-hidden="true">
            {casePage.hero.alt}
          </figcaption>
        </figure>
      ) : (
        <NewProjectLandscape
          name={view.name}
          palette={view.landscape}
          rounded
          className={`${styles.hero} ${styles.landscape}`}
        />
      )}

      {casePage.sections.map((section, index) => (
        <Section key={index} section={section} host={host} />
      ))}

      <nav className={styles.adjacent} aria-label={text.adjacent.label}>
        {prev && (
          <SiteLink href={prev.caseHref} className={styles.neighbour}>
            <span className={styles.label}>
              <span aria-hidden="true">← </span>
              {text.adjacent.previous}
            </span>{" "}
            <span className={styles.neighbourName}>{prev.name}</span>
          </SiteLink>
        )}
        {next ? (
          <SiteLink
            href={next.caseHref}
            className={`${styles.neighbour} ${styles.neighbourNext}`}
          >
            <span className={styles.label}>
              {text.adjacent.next}
              <span aria-hidden="true"> →</span>
            </span>{" "}
            <span className={styles.neighbourName}>{next.name}</span>
          </SiteLink>
        ) : (
          <SiteLink
            href={text.adjacent.all.href}
            className={`${styles.neighbour} ${styles.neighbourNext}`}
          >
            <span className={styles.label}>
              {text.adjacent.all.label}
              <span aria-hidden="true"> →</span>
            </span>{" "}
            <span className={styles.neighbourName}>
              {text.adjacent.all.name}
            </span>
          </SiteLink>
        )}
      </nav>

      <section className={styles.panel} aria-labelledby="project-contact">
        <p className={styles.status}>
          <i aria-hidden="true" />
          {site.status}
        </p>
        <h2 id="project-contact">{text.contact.heading}</h2>
        <p>{text.contact.text}</p>
        <div className={styles.panelActions}>
          <SiteLink
            href={mailHref(site.email)}
            className={`${shared.pill} ${styles.pillLight}`}
          >
            {site.email}
          </SiteLink>
          <SiteLink
            href={text.contact.cv.href}
            className={`${shared.pill} ${styles.pillGhost}`}
          >
            {text.contact.cv.name}
          </SiteLink>
        </div>
      </section>
    </article>
  );
}
