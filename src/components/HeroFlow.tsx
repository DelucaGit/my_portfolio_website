"use client";

import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import SiteLink from "@/components/SiteLink";
import { site } from "@/data/site";
import {
  MOTION_WELCOME_EXPRESSION,
  motionWelcome,
  useMotionWelcome,
  VISIBLE_SHARE,
} from "@/lib/motion-welcome";
import styles from "./HeroFlow.module.css";

/**
 * When each part comes in, in seconds from the start of the play. A part
 * takes half a second to fade in, so the panel rests half a second after
 * `published`.
 */
const STARTS_AT = {
  issue: 0.2,
  branch: 1,
  /** The first commit, and with it the code step. */
  code: 1.8,
  tests: 3.5,
  passed: 4.5,
  pullRequest: 5.2,
  published: 6,
};

/** The commits come in this many seconds apart, and the note as long after the last one. */
const COMMIT_EVERY = 0.5;

/** When commit number `index` comes in. The note takes the place after the last commit. */
const commitStartsAt = (index: number) =>
  STARTS_AT.code + index * COMMIT_EVERY;

/**
 * If the page has not woken up this many seconds after the script below armed
 * the panel, the style sheet shows the finished panel by itself (`--unaided`).
 */
const UNAIDED_AFTER = 6;

/**
 * Runs as the page is read, before the first paint: hides the steps for a
 * visitor who will see them play, so the finished panel never shows first.
 */
const ARM_SCRIPT = `(function(){try{if(${MOTION_WELCOME_EXPRESSION})document.currentScript.previousElementSibling.setAttribute("data-play","armed")}catch(e){}})()`;

/** `--at`: when a part comes in. */
function startsAt(at: number): CSSProperties {
  return { "--at": `${at}s` } as CSSProperties;
}

/** A step also has `--until`: when its node is marked as done. */
function stepTiming(at: number, doneAt: number): CSSProperties {
  return { ...startsAt(at), "--until": `${doneAt}s` } as CSSProperties;
}

function Check() {
  return (
    <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M3 6.2 5.2 8.4 9.2 3.9" />
    </svg>
  );
}

function Step({
  label,
  at,
  until,
  children,
}: {
  label: string;
  at: number;
  /** When the next step begins. The last step has none. */
  until?: number;
  children: ReactNode;
}) {
  const last = until === undefined;
  /* A step is done when the next one begins; the last one as soon as it comes in. */
  const doneAt = until ?? at;

  return (
    <li
      className={styles.step}
      data-last={last || undefined}
      style={stepTiming(at, doneAt)}
    >
      <span className={styles.node} aria-hidden="true">
        <span className={styles.nodePending} />
        {!last && <span className={styles.nodeActive} />}
        <span className={styles.nodeDone}>
          <Check />
        </span>
      </span>
      {!last && <span className={styles.rail} aria-hidden="true" />}
      <span className={styles.label}>{label}</span>
      <div className={styles.content}>{children}</div>
    </li>
  );
}

/**
 * The hero flow: one real piece of work from GitHub in six steps, from issue
 * to published. The steps come in one after the other, once, when the panel is
 * on screen; then it rests.
 *
 * The server sends the finished panel, and that is what a visitor gets with
 * reduced motion, data saving or no JavaScript. The play is CSS only (see
 * `[data-play]` in the style sheet): "armed" (from the script in the HTML) and
 * "waiting" (from here) hide the steps, "playing" lets them in. A hidden step
 * keeps its place and is still read by screen readers.
 */
export default function HeroFlow() {
  const flow = site.hero.flow;
  const panelRef = useRef<HTMLElement>(null);
  const canPlay = useMotionWelcome();
  /* Once the play has started, or the finished panel has been shown, it never plays again. */
  const settled = useRef(false);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    /* Armed by the script, and the page woke up so late that the style sheet
       is showing the finished panel by itself: it stays shown. */
    const shownUnaided =
      panel.dataset.play === "armed" &&
      Number(document.timeline.currentTime) >= UNAIDED_AFTER * 1000;

    /* `canPlay` is still the server's yes while the page wakes up, so ask the browser too. */
    if (settled.current || shownUnaided || !canPlay || !motionWelcome()) {
      settled.current = true;
      delete panel.dataset.play;
      return;
    }

    const play = () => {
      settled.current = true;
      panel.dataset.play = "playing";
    };

    panel.dataset.play = "waiting";
    if (!("IntersectionObserver" in window)) {
      play();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.intersectionRatio >= VISIBLE_SHARE)) {
          observer.disconnect();
          play();
        }
      },
      { threshold: VISIBLE_SHARE },
    );
    observer.observe(panel);
    return () => observer.disconnect();
  }, [canPlay]);

  return (
    <>
      {/* suppressHydrationWarning: the script below may add data-play before
          React starts, and React must leave it alone. */}
      <figure
        ref={panelRef}
        className={styles.panel}
        aria-label={flow.label}
        style={{ "--unaided": `${UNAIDED_AFTER}s` } as CSSProperties}
        suppressHydrationWarning
      >
        <header className={styles.head}>
          <p className={styles.heading}>{flow.heading}</p>
          <p className={styles.sub}>{flow.text}</p>
        </header>

        <ol className={styles.steps}>
          <Step
            label={flow.issue.label}
            at={STARTS_AT.issue}
            until={STARTS_AT.branch}
          >
            <p className={styles.lead}>{flow.issue.text}</p>
            <p className={styles.quiet}>
              <SiteLink href={flow.issue.href} external className={styles.link}>
                <span className={styles.ref}>{flow.issue.number}</span>{" "}
                {flow.issue.title}
              </SiteLink>{" "}
              <span className={styles.meta}>{flow.issue.opened}</span>
            </p>
          </Step>

          <Step
            label={flow.branch.label}
            at={STARTS_AT.branch}
            until={STARTS_AT.code}
          >
            <span className={styles.chip}>
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="4.5" cy="3.5" r="1.75" />
                <circle cx="4.5" cy="12.5" r="1.75" />
                <circle cx="11.5" cy="5.5" r="1.75" />
                <path d="M4.5 5.25v5.5M11.5 7.25c0 2.5-7 1.5-7 3.5" />
              </svg>
              {flow.branch.name}
            </span>
          </Step>

          <Step
            label={flow.code.label}
            at={STARTS_AT.code}
            until={STARTS_AT.tests}
          >
            <ul className={styles.commits}>
              {flow.code.commits.map((commit, index) => (
                <li
                  key={commit.hash}
                  className={styles.commit}
                  style={startsAt(commitStartsAt(index))}
                >
                  <span className={styles.hash}>{commit.hash}</span>
                  <span className={styles.subject}>{commit.subject}</span>
                </li>
              ))}
            </ul>
            <p
              className={`${styles.quiet} ${styles.note}`}
              style={startsAt(commitStartsAt(flow.code.commits.length))}
            >
              {flow.code.note}
            </p>
          </Step>

          <Step
            label={flow.tests.label}
            at={STARTS_AT.tests}
            until={STARTS_AT.pullRequest}
          >
            <p>
              <span
                className={styles.verdict}
                style={startsAt(STARTS_AT.passed)}
              >
                {/* Only part of the play: the finished panel says "Godkända". */}
                <span className={styles.running} aria-hidden="true">
                  <i />
                  {flow.tests.running}
                </span>
                <span className={styles.passed}>
                  <Check />
                  {flow.tests.passed}
                </span>
              </span>{" "}
              <span className={styles.quiet}>{flow.tests.checks}</span>
            </p>
          </Step>

          <Step
            label={flow.pullRequest.label}
            at={STARTS_AT.pullRequest}
            until={STARTS_AT.published}
          >
            <p>
              <span className={styles.ref}>{flow.pullRequest.number}</span>{" "}
              <span>
                {flow.pullRequest.merged}{" "}
                <span className={styles.code}>{flow.pullRequest.base}</span>
              </span>{" "}
              <span className={styles.meta}>{flow.pullRequest.time}</span>
            </p>
          </Step>

          <Step label={flow.published.label} at={STARTS_AT.published}>
            <p className={styles.quiet}>{flow.published.text}</p>
          </Step>
        </ol>

        <footer className={styles.foot}>
          <SiteLink
            href={flow.repo.href}
            external
            className={`${styles.link} ${styles.repo}`}
          >
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M4 2.5h8.5v11H4.75a1.75 1.75 0 0 1 0-3.5H12.5M4 2.5a1 1 0 0 0-1 1v8.25" />
            </svg>
            {flow.repo.name}
          </SiteLink>
          <span>{flow.fetched}</span>
        </footer>
      </figure>
      {/* A script that React puts on the page itself never runs, and React
          warns about it; there the layout effect above does the same job.
          So the script is only a script in the HTML from the server. */}
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: ARM_SCRIPT }}
      />
    </>
  );
}
