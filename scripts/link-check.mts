// The link check: asks live sites if they are still there and writes the
// answers to a file that the build reads (src/lib/build-inputs.ts).
// scripts/check-sites.mjs runs it from the command line.
//
// A site counts as ended ONLY when
//   - its domain does not exist (the name servers say so), or
//   - it answers 404 or 410 (after redirects).
// Everything else that is not a normal answer (a timeout, 5xx, 403, a refused
// connection, a broken certificate, no network) is "unknown", and the button
// to the site stays. The site must never claim a customer has left when the
// customer's site is only down for a moment.
//
// The check never fails: whatever goes wrong, it says so and returns, so a
// failed check cannot stop a deploy. No result file = nothing ended.
//
// It reaches the sites only through `fetch` and `domainIsGone`: the real
// ones by default, recorded answers in the tests.
import { Resolver } from "node:dns/promises";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { CheckedSite, SiteCheckResult } from "../src/lib/site-check.ts";

export type LinkCheckOptions = {
  /** The addresses to ask, exactly as `siteUrl` gives them */
  urls: readonly string[];
  /** Where the result file is written */
  out: string;
  /** How long a site (and a name server) may take to answer, in ms */
  timeout: number;
  /** Defaults to the real `fetch` */
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
  /**
   * True only when the name servers answer "no such domain" for the host.
   * Defaults to asking the real name servers.
   */
  domainIsGone?: (hostname: string, timeout: number) => Promise<boolean>;
  /** Where the findings are printed; defaults to the real console */
  console?: Pick<Console, "log" | "error">;
};

/** A generic name: it tells the site what is asking, nothing about who. */
const USER_AGENT = "site-link-check/1.0 (automated check of outgoing links)";
const ENDED_ANSWERS = [404, 410];

/** Asks every address, writes the result file and prints what it found. */
export async function runLinkCheck({
  urls,
  out,
  timeout,
  fetch = globalThis.fetch,
  domainIsGone = askNameServers,
  console = globalThis.console,
}: LinkCheckOptions): Promise<void> {
  try {
    const answers = await Promise.all(
      urls.map((url) => checkSite(url, { timeout, fetch, domainIsGone })),
    );
    const sites = Object.fromEntries(urls.map((url, i) => [url, answers[i]]));

    for (const [url, { status, detail }] of Object.entries(sites)) {
      console.log(`${status.padEnd(7)} ${url}  (${detail})`);
    }

    await mkdir(dirname(out), { recursive: true });
    const result: SiteCheckResult = {
      checkedAt: new Date().toISOString(),
      sites,
    };
    await writeFile(out, JSON.stringify(result, null, 2) + "\n");
    console.log(`Wrote ${out}`);
  } catch (error) {
    // Never stop the deploy: without a result file every button stays.
    console.error(
      `link check: the check did not finish (${error instanceof Error ? error.message : error}).`,
    );
    console.error(
      "link check: no result was written, so no site is marked as ended.",
    );
  }
}

async function checkSite(
  url: string,
  {
    timeout,
    fetch,
    domainIsGone,
  }: Required<Pick<LinkCheckOptions, "timeout" | "fetch" | "domainIsGone">>,
): Promise<CheckedSite> {
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(timeout),
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,*/*;q=0.8" },
    });
    // Only the status is needed; do not download the page.
    await response.body?.cancel().catch(() => {});
    const detail = `HTTP ${response.status}`;
    if (ENDED_ANSWERS.includes(response.status)) {
      return { status: "ended", detail };
    }
    if (response.ok) return { status: "ok", detail };
    return { status: "unknown", detail };
  } catch (error) {
    const code = errorCode(error);
    if (code === "ENOTFOUND") {
      const gone = await domainIsGone(new URL(url).hostname, timeout).catch(
        () => false,
      );
      if (gone) return { status: "ended", detail: "the domain does not exist" };
      return { status: "unknown", detail: "the domain could not be looked up" };
    }
    if (code === "TimeoutError" || code === "AbortError") {
      return { status: "unknown", detail: `no answer within ${timeout} ms` };
    }
    return { status: "unknown", detail: code };
  }
}

/** The error code at the bottom of a failed fetch ("ENOTFOUND", "ECONNREFUSED" …). */
function errorCode(error: unknown): string {
  for (let e = error as { code?: unknown; cause?: unknown } | undefined; e; ) {
    if (typeof e.code === "string") return e.code;
    e = e.cause as typeof e;
  }
  return (error as { name?: string } | undefined)?.name ?? "error";
}

/**
 * A lookup that fails for any other reason than "no such domain" (no
 * network, a slow name server) is not an answer, and then the domain is not
 * counted as gone.
 */
async function askNameServers(hostname: string, timeout: number) {
  const resolver = new Resolver({ timeout, tries: 2 });
  const answers = await Promise.allSettled([
    resolver.resolve4(hostname),
    resolver.resolve6(hostname),
  ]);
  return answers.every(
    (answer) =>
      answer.status === "rejected" &&
      (answer.reason as { code?: string })?.code === "ENOTFOUND",
  );
}
