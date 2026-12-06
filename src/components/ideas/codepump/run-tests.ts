import type { TestCase } from "./session";

export type TestResult = {
  call: string;
  expected: string;
  /** What the code returned. */
  actual?: string;
  /** Why the code returned nothing: the error it threw, or the time limit. */
  error?: string;
  passed: boolean;
};

/** How long the visitor's code may run before the worker is stopped. */
const TIME_LIMIT_MS = 2000;

/**
 * Writes a value as JavaScript would show it: "Hej", [20, 40], true. Kept as
 * source text, so the worker and the page run the very same function and no
 * build step can change it into something that needs a helper.
 */
const FORMAT_VALUE_SOURCE = `function formatValue(value) {
  if (value === undefined) return "undefined";
  if (typeof value === "string") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(formatValue).join(", ") + "]";
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value).map(
      ([key, item]) => key + ": " + formatValue(item),
    );
    return "{ " + entries.join(", ") + " }";
  }
  return String(value);
}`;

export const formatValue = new Function(
  `return ${FORMAT_VALUE_SOURCE}`,
)() as (value: unknown) => string;

/** An answer as the visitor may type it, without spaces and with one kind of quote. */
export function sameAnswer(typed: string, answer: string): boolean {
  const plain = (text: string) => text.replace(/\s+/g, "").replace(/'/g, '"');
  return plain(typed) !== "" && plain(typed) === plain(answer);
}

/**
 * Runs in the worker: the visitor's code, once for each call, in its own
 * function scope.
 */
const WORKER_SOURCE = `
${FORMAT_VALUE_SOURCE}
self.onmessage = (event) => {
  const { code, cases } = event.data;
  const results = cases.map(({ call, expected }) => {
    try {
      const actual = new Function(code + "\\nreturn (" + call + ");")();
      return { call, actual: formatValue(actual), expected: formatValue(expected) };
    } catch (error) {
      const message = error instanceof Error ? error.name + ": " + error.message : String(error);
      return { call, error: message, expected: formatValue(expected) };
    }
  });
  self.postMessage(results.map((result) => ({
    ...result,
    passed: result.error === undefined && result.actual === result.expected,
  })));
};
`;

/**
 * Runs the visitor's code against the cases in a Web Worker, so a loop that
 * never ends cannot lock the page. The code stays in the browser.
 */
export function runTests(code: string, cases: TestCase[]): Promise<TestResult[]> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(
      new Blob([WORKER_SOURCE], { type: "text/javascript" }),
    );
    const worker = new Worker(url);
    const finish = (results: TestResult[]) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(results);
    };
    const failAll = (reason: string) =>
      finish(
        cases.map(({ call, expected }) => ({
          call,
          expected: formatValue(expected),
          error: reason,
          passed: false,
        })),
      );
    const timer = setTimeout(
      () => failAll("Tog för lång tid. Finns det en loop som aldrig tar slut?"),
      TIME_LIMIT_MS,
    );
    worker.onmessage = (event: MessageEvent<TestResult[]>) =>
      finish(event.data);
    worker.onerror = (event) => {
      event.preventDefault();
      failAll(event.message || "Koden gick inte att köra.");
    };
    worker.postMessage({ code, cases });
  });
}
