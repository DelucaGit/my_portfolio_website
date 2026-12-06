/**
 * One pass in the CodePump prototype: what the visitor reads, writes and is
 * tested on. The exercises are written for the prototype; in the real gym
 * they come from Exercism.
 */

/** One call to the visitor's code and the value it must return. */
export type TestCase = {
  /** A call written as JavaScript, for example `greet("Alice")`. */
  call: string;
  expected: unknown;
};

export type Exercise = {
  name: string;
  /** What to build, in one or two sentences. */
  task: string;
  /** What the editor holds when the exercise starts. */
  starter: string;
  /** Shown when the visitor gives up. */
  solution: string;
  cases: TestCase[];
};

export type WarmupQuestion = {
  code: string;
  /** The call the visitor predicts the result of. */
  call: string;
  /** The real result, written as JavaScript would show it. */
  answer: string;
};

export type Stage = "warmup" | "sets" | "lift" | "cooldown";

export const stages: { id: Stage; name: string; minutes: number }[] = [
  { id: "warmup", name: "Uppvärmning", minutes: 5 },
  { id: "sets", name: "Set", minutes: 15 },
  { id: "lift", name: "Huvudlyft", minutes: 15 },
  { id: "cooldown", name: "Nedvarvning", minutes: 2 },
];

export const warmup: WarmupQuestion[] = [
  {
    code: `function tally(words) {
  const counts = {};
  for (const word of words) {
    counts[word] = (counts[word] ?? 0) + 1;
  }
  return counts;
}`,
    call: `tally(["ja", "nej", "ja"]).ja`,
    answer: "2",
  },
  {
    code: `function pick(numbers) {
  return numbers
    .filter((n) => n % 2 === 0)
    .map((n) => n * 10);
}`,
    call: `pick([1, 2, 3, 4])`,
    answer: "[20, 40]",
  },
];

export const sets: Exercise[] = [
  {
    name: "Hälsa",
    task: 'Skriv greet(name), som returnerar en hälsning: greet("Alice") ger "Hej, Alice!".',
    starter: `function greet(name) {

}`,
    solution: `function greet(name) {
  return \`Hej, \${name}!\`;
}`,
    cases: [
      { call: `greet("Alice")`, expected: "Hej, Alice!" },
      { call: `greet("Marcel")`, expected: "Hej, Marcel!" },
    ],
  },
  {
    name: "Skottår",
    task: "Skriv isLeapYear(year). Ett år är skottår om det är delbart med 4, utom om det är delbart med 100 men inte med 400.",
    starter: `function isLeapYear(year) {

}`,
    solution: `function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}`,
    cases: [
      { call: `isLeapYear(2024)`, expected: true },
      { call: `isLeapYear(2023)`, expected: false },
      { call: `isLeapYear(1900)`, expected: false },
      { call: `isLeapYear(2000)`, expected: true },
    ],
  },
  {
    name: "Jämna tal",
    task: "Skriv sumOfEvens(numbers), som returnerar summan av de jämna talen i listan.",
    starter: `function sumOfEvens(numbers) {

}`,
    solution: `function sumOfEvens(numbers) {
  let sum = 0;
  for (const n of numbers) {
    if (n % 2 === 0) sum += n;
  }
  return sum;
}`,
    cases: [
      { call: `sumOfEvens([1, 2, 3, 4])`, expected: 6 },
      { call: `sumOfEvens([])`, expected: 0 },
      { call: `sumOfEvens([7, 9])`, expected: 0 },
      { call: `sumOfEvens([-2, 2, 10])`, expected: 10 },
    ],
  },
];

export const lift: Exercise = {
  name: "Rövarspråket",
  task: 'Skriv rovarsprak(text). Varje konsonant dubblas med ett o emellan, så "hej" blir "hohejoj". Vokaler (a, e, i, o, u, y, å, ä, ö) och mellanslag står kvar som de är.',
  starter: `function rovarsprak(text) {

}`,
  solution: `function rovarsprak(text) {
  const consonant = /[bcdfghjklmnpqrstvwxz]/;
  let result = "";
  for (const letter of text) {
    result += consonant.test(letter) ? letter + "o" + letter : letter;
  }
  return result;
}`,
  cases: [
    { call: `rovarsprak("hej")`, expected: "hohejoj" },
    { call: `rovarsprak("kod")`, expected: "kokodod" },
    {
      call: `rovarsprak("gym varje vecka")`,
      expected: "gogymom vovarorjoje vovecockoka",
    },
    { call: `rovarsprak("")`, expected: "" },
  ],
};

/**
 * An example of the training log, shown in the cooldown. The prototype saves
 * nothing; the page says so.
 */
export const exampleLog: { week: string; passes: number; level: number }[] = [
  { week: "v. 44", passes: 2, level: 1 },
  { week: "v. 45", passes: 1, level: 1 },
  { week: "v. 46", passes: 2, level: 2 },
  { week: "v. 47", passes: 2, level: 2 },
  { week: "v. 48", passes: 2, level: 3 },
];
