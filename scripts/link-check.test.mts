import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { SiteCheckResult } from "../src/lib/site-check.ts";
import { runLinkCheck, type LinkCheckOptions } from "./link-check.mts";

/**
 * The link check, run against recorded answers: no request leaves the
 * machine. Each address on the made-up site answers the way a customer's
 * site can answer.
 */

const SITE = "https://kund.example";

/** A recorded answer: a status, or a redirect to another address. */
type RecordedAnswer = { status: number } | { redirectTo: string };

const answers: Record<string, RecordedAnswer> = {
  [`${SITE}/200`]: { status: 200 },
  [`${SITE}/404`]: { status: 404 },
  [`${SITE}/410`]: { status: 410 },
  [`${SITE}/500`]: { status: 500 },
  [`${SITE}/503`]: { status: 503 },
  [`${SITE}/403`]: { status: 403 },
  [`${SITE}/moved-to-200`]: { redirectTo: `${SITE}/200` },
  [`${SITE}/moved-to-410`]: { redirectTo: `${SITE}/410` },
};

/**
 * A fetch that answers from the recordings and follows redirects when asked
 * to, as the real one does. `/slow` never answers, until the request is
 * aborted. An address on another host fails the way a failed lookup does.
 */
function recordedSites(failure?: () => unknown): LinkCheckOptions["fetch"] {
  return async function fetch(url, init) {
    if (failure) throw failure();
    if (url === `${SITE}/slow`) {
      return new Promise((_, reject) => {
        init.signal?.addEventListener("abort", () =>
          reject(init.signal?.reason),
        );
      });
    }
    const answer = answers[url];
    if (!answer) throw lookupFailed();
    if ("redirectTo" in answer) {
      if (init.redirect !== "follow") {
        return new Response(null, {
          status: 301,
          headers: { Location: answer.redirectTo },
        });
      }
      return fetch(answer.redirectTo, init);
    }
    return new Response("<h1>Hej</h1>", {
      status: answer.status,
      headers: { "Content-Type": "text/html" },
    });
  };
}

/** How Node's fetch fails when a host name cannot be looked up. */
function lookupFailed() {
  const cause = Object.assign(new Error("getaddrinfo ENOTFOUND"), {
    code: "ENOTFOUND",
  });
  return new TypeError("fetch failed", { cause });
}

/** The name servers' answer: is the domain gone? Never asked for real. */
const nameServersSay = (gone: boolean) => async () => gone;

const quiet = { log() {}, error() {} };

async function resultFile(name: string) {
  const dir = await mkdtemp(join(tmpdir(), "link-check-"));
  return join(dir, `${name}.json`);
}

/** Runs the check on these addresses and returns the file it wrote. */
async function check(
  urls: string[],
  options: Partial<LinkCheckOptions> = {},
): Promise<SiteCheckResult> {
  const out = await resultFile("result");
  await runLinkCheck({
    urls,
    out,
    timeout: 50,
    fetch: recordedSites(),
    domainIsGone: nameServersSay(false),
    console: quiet,
    ...options,
  });
  return JSON.parse(await readFile(out, "utf8"));
}

function statuses(result: SiteCheckResult) {
  return Object.fromEntries(
    Object.entries(result.sites).map(([url, site]) => [
      url.slice(SITE.length),
      site.status,
    ]),
  );
}

test("only a site that answers 404 or 410 counts as ended", async () => {
  const urls = ["200", "404", "410", "500", "503", "403"].map(
    (path) => `${SITE}/${path}`,
  );

  const result = await check(urls);

  assert.deepEqual(statuses(result), {
    "/200": "ok",
    "/404": "ended",
    "/410": "ended",
    "/500": "unknown",
    "/503": "unknown",
    "/403": "unknown",
  });
  assert.equal(Number.isNaN(Date.parse(result.checkedAt)), false);
});

test("the check follows a redirect and judges where it ends up", async () => {
  const result = await check([`${SITE}/moved-to-200`, `${SITE}/moved-to-410`]);

  assert.deepEqual(statuses(result), {
    "/moved-to-200": "ok",
    "/moved-to-410": "ended",
  });
});

test("a site that does not answer in time is unknown, not ended", async () => {
  const result = await check([`${SITE}/slow`], { timeout: 20 });

  assert.deepEqual(result.sites[`${SITE}/slow`], {
    status: "unknown",
    detail: "no answer within 20 ms",
  });
});

test("a site nobody is listening on is unknown, not ended", async () => {
  const refused = () =>
    new TypeError("fetch failed", {
      cause: Object.assign(new Error("connect ECONNREFUSED"), {
        code: "ECONNREFUSED",
      }),
    });

  const result = await check([`${SITE}/200`], {
    fetch: recordedSites(refused),
  });

  assert.equal(result.sites[`${SITE}/200`].status, "unknown");
});

test("a domain that does not exist counts as ended", async () => {
  const url = "https://kunden-har-avslutat-projektet.invalid/";

  const result = await check([url], { domainIsGone: nameServersSay(true) });

  assert.deepEqual(result.sites[url], {
    status: "ended",
    detail: "the domain does not exist",
  });
});

test("a domain the name servers cannot confirm as gone is unknown", async () => {
  const url = "https://kunden-har-avslutat-projektet.invalid/";
  const nameServersDoNotAnswer = async () => {
    throw new Error("queryA ETIMEOUT");
  };

  const notGone = await check([url], { domainIsGone: nameServersSay(false) });
  const noAnswer = await check([url], { domainIsGone: nameServersDoNotAnswer });

  assert.equal(notGone.sites[url].status, "unknown");
  assert.equal(noAnswer.sites[url].status, "unknown");
});

test("the check never stops the deploy, whatever happens", async () => {
  // A result file that cannot be written (package.json is not a folder).
  const errors: string[] = [];

  await runLinkCheck({
    urls: [`${SITE}/200`],
    out: join("package.json", "result.json"),
    timeout: 50,
    fetch: recordedSites(),
    console: { log() {}, error: (line: string) => errors.push(line) },
  });

  assert.match(errors.join("\n"), /no site is marked as ended/);
});
