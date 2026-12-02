import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { updateBuildLog } from "./build-log.mts";

type RecordedAnswer = { status: number; link?: string; body: unknown };

const recordings: Record<string, RecordedAnswer> = JSON.parse(
  await readFile(new URL("./build-log-recordings.json", import.meta.url), "utf8"),
);

function recordedGitHub(answers: Record<string, RecordedAnswer> = recordings) {
  const asked: { url: string; headers: Headers }[] = [];
  const fetch = async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    asked.push({ url, headers: new Headers(init?.headers) });
    const answer = answers[url];
    if (!answer) return new Response("Not Found", { status: 404 });
    const headers = new Headers({ "content-type": "application/json" });
    if (answer.link) headers.set("link", answer.link);
    return new Response(JSON.stringify(answer.body), {
      status: answer.status,
      headers,
    });
  };
  return { fetch, asked };
}

async function buildLogFile(content = "{}\n") {
  const dir = await mkdtemp(join(tmpdir(), "build-log-"));
  const file = join(dir, "build-log.json");
  await writeFile(file, content);
  return file;
}

async function readLog(file: string) {
  return JSON.parse(await readFile(file, "utf8"));
}

const UNICLEAN = "DelucaGit/UniClean-Website";
const uniclean = {
  slug: "uniclean-partners",
  buildLog: { repository: UNICLEAN },
};

async function unicleanMerges() {
  const file = await buildLogFile();
  const { fetch } = recordedGitHub();
  await updateBuildLog({ projects: [uniclean], file, token: "t", fetch });
  const merges: { number: number }[] = (await readLog(file))[UNICLEAN];
  return merges;
}

function byNumber<T extends { number: number }>(merges: T[], number: number) {
  return merges.find((merge) => merge.number === number);
}

test("a merged pull request is told by its portfolio line", async () => {
  const merges = await unicleanMerges();

  assert.deepEqual(byNumber(merges, 3), {
    number: 3,
    mergedAt: "2026-03-02T09:15:00Z",
    line: "Startsidan visar nu appens tre steg för kunder.",
    fromTitle: false,
  });
});

test("the title stands in when the portfolio line is missing", async () => {
  const merges = await unicleanMerges();

  assert.deepEqual(byNumber(merges, 5), {
    number: 5,
    mergedAt: "2026-04-10T14:30:00Z",
    line: "Add contact form",
    fromTitle: true,
  });
});

test("the title stands in when the portfolio line is empty", async () => {
  const merges = await unicleanMerges();

  assert.deepEqual(byNumber(merges, 4), {
    number: 4,
    mergedAt: "2026-03-20T16:00:00Z",
    line: "Fix footer links",
    fromTitle: true,
  });
});

test("every merge is there, oldest merge first, across pages", async () => {
  const merges = await unicleanMerges();

  assert.deepEqual(
    merges.map((merge) => merge.number),
    [1, 3, 2, 4, 5],
  );
});

test("a pull request closed without a merge is left out", async () => {
  const merges = await unicleanMerges();

  assert.equal(byNumber(merges, 6), undefined);
});

test("only repositories switched on in the project data are read", async () => {
  const file = await buildLogFile(
    JSON.stringify({ "DelucaGit/Old-Project": [] }, null, 2),
  );
  const { fetch, asked } = recordedGitHub();
  const takkoll = { slug: "takkoll" };

  await updateBuildLog({
    projects: [takkoll, uniclean],
    file,
    token: "t",
    fetch,
  });

  assert.deepEqual(Object.keys(await readLog(file)), [UNICLEAN]);
  assert.ok(asked.every(({ url }) => !url.includes("TakKoll")));
});

test("every request to GitHub carries the token, so private repositories can be read", async () => {
  const file = await buildLogFile();
  const { fetch, asked } = recordedGitHub();

  await updateBuildLog({ projects: [uniclean], file, token: "secret", fetch });

  assert.equal(asked.length, 2);
  for (const { headers } of asked) {
    assert.equal(headers.get("authorization"), "Bearer secret");
    assert.equal(headers.get("accept"), "application/vnd.github+json");
  }
});

test("the file is left as it is when nothing new was merged", async () => {
  const file = await buildLogFile();
  const { fetch } = recordedGitHub();
  const first = await updateBuildLog({
    projects: [uniclean],
    file,
    token: "t",
    fetch,
  });
  const asCheckedOutOnWindows = (await readFile(file, "utf8")).replaceAll(
    "\n",
    "\r\n",
  );
  await writeFile(file, asCheckedOutOnWindows);

  const second = await updateBuildLog({
    projects: [uniclean],
    file,
    token: "t",
    fetch,
  });

  assert.deepEqual([first, second], [{ changed: true }, { changed: false }]);
  assert.equal(await readFile(file, "utf8"), asCheckedOutOnWindows);
});

test("a failed fetch writes nothing", async () => {
  const before = `${JSON.stringify({ [UNICLEAN]: [] }, null, 2)}\n`;
  const file = await buildLogFile(before);
  const { fetch } = recordedGitHub();
  const privateCustomer = {
    slug: "private-customer",
    buildLog: { repository: "DelucaGit/Private-Customer" },
  };

  await assert.rejects(
    updateBuildLog({
      projects: [uniclean, privateCustomer],
      file,
      token: "t",
      fetch,
    }),
    /DelucaGit\/Private-Customer.*404/,
  );

  assert.equal(await readFile(file, "utf8"), before);
});

test("a fetch that cannot reach GitHub writes nothing", async () => {
  const before = `${JSON.stringify({ [UNICLEAN]: [] }, null, 2)}\n`;
  const file = await buildLogFile(before);
  const offline = async () => {
    throw new TypeError("fetch failed");
  };

  await assert.rejects(
    updateBuildLog({ projects: [uniclean], file, token: "t", fetch: offline }),
  );

  assert.equal(await readFile(file, "utf8"), before);
});
