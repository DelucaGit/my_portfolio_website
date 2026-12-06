"use client";

import { useEffect, useId, useState } from "react";
import { BrowserWindow } from "@/components/ui/BrowserWindow";
import shared from "@/styles/shared.module.css";
import styles from "./CodePump.module.css";
import { runTests, sameAnswer, type TestResult } from "./run-tests";
import {
  exampleLog,
  lift,
  sets,
  stages,
  warmup,
  type Exercise,
  type WarmupQuestion,
} from "./session";

/** The pass number and level the prototype pretends to be at. */
const PASS_NUMBER = 15;
const LEVEL = 3;

type WarmupState = { typed: string; outcome?: "right" | "wrong" | "shown" };

type ExerciseState = {
  code: string;
  results?: TestResult[];
  running: boolean;
  outcome?: "passed" | "gaveUp";
};

const exercises = [...sets, lift];

function freshExercises(): ExerciseState[] {
  return exercises.map((exercise) => ({
    code: exercise.starter,
    running: false,
  }));
}

function clock(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * A clickable sketch of one pass in CodePump: warmup, sets, main lift and
 * cooldown, in that order. The tests run for real, in a worker in the
 * visitor's browser. Nothing is saved.
 */
export default function CodePumpPrototype() {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [stage, setStage] = useState(0);
  const [setIndex, setSetIndex] = useState(0);
  const [answers, setAnswers] = useState<WarmupState[]>(() =>
    warmup.map(() => ({ typed: "" })),
  );
  const [work, setWork] = useState<ExerciseState[]>(freshExercises);

  useEffect(() => {
    if (startedAt === null || finishedAt !== null) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [startedAt, finishedAt]);

  const elapsed =
    startedAt === null ? 0 : (finishedAt ?? Math.max(now, startedAt)) - startedAt;

  function start() {
    const time = Date.now();
    setStartedAt(time);
    setNow(time);
  }

  function restart() {
    setStartedAt(null);
    setFinishedAt(null);
    setStage(0);
    setSetIndex(0);
    setAnswers(warmup.map(() => ({ typed: "" })));
    setWork(freshExercises());
  }

  function goTo(next: number) {
    setStage(next);
    if (stages[next].id === "cooldown") setFinishedAt(Date.now());
  }

  function updateWork(index: number, change: Partial<ExerciseState>) {
    setWork((current) =>
      current.map((item, i) => (i === index ? { ...item, ...change } : item)),
    );
  }

  async function test(index: number) {
    updateWork(index, { running: true });
    const results = await runTests(work[index].code, exercises[index].cases);
    const passed = results.every((result) => result.passed);
    setWork((current) =>
      current.map((item, i) =>
        i === index
          ? {
              ...item,
              results,
              running: false,
              outcome: item.outcome ?? (passed ? "passed" : undefined),
            }
          : item,
      ),
    );
  }

  const current = stages[stage];

  return (
    <div className={styles.prototype}>
      <BrowserWindow title="localhost:3000 · CodePump" note="JavaScript">
        <div className={styles.app}>
          <div className={styles.top}>
            <p className={styles.pass}>
              Pass {PASS_NUMBER} <span>· nivå {LEVEL}</span>
            </p>
            <p className={styles.timer}>
              <span className={shared.vh}>Tid i passet: </span>
              <span role="timer" aria-live="off">
                {clock(elapsed)}
              </span>
            </p>
          </div>

          <ol className={styles.stages} aria-label="Passets delar">
            {stages.map((item, index) => (
              <li
                key={item.id}
                className={styles.stage}
                data-state={
                  startedAt === null
                    ? undefined
                    : index < stage
                      ? "done"
                      : index === stage
                        ? "now"
                        : undefined
                }
                aria-current={
                  startedAt !== null && index === stage ? "step" : undefined
                }
              >
                <span className={styles.stageNumber} aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {item.name}
              </li>
            ))}
          </ol>

          <div className={styles.body}>
            {startedAt === null ? (
              <Intro onStart={start} />
            ) : current.id === "warmup" ? (
              <Warmup
                answers={answers}
                setAnswers={setAnswers}
                onNext={() => goTo(1)}
              />
            ) : current.id === "sets" ? (
              <ExercisePanel
                key={setIndex}
                heading={`Set ${setIndex + 1} av ${sets.length}: ${sets[setIndex].name}`}
                exercise={sets[setIndex]}
                state={work[setIndex]}
                onCode={(code) => updateWork(setIndex, { code })}
                onTest={() => test(setIndex)}
                onGiveUp={() => updateWork(setIndex, { outcome: "gaveUp" })}
                next={
                  setIndex < sets.length - 1
                    ? { name: "Nästa set", go: () => setSetIndex(setIndex + 1) }
                    : { name: "Till huvudlyftet", go: () => goTo(2) }
                }
              />
            ) : current.id === "lift" ? (
              <ExercisePanel
                heading={`Huvudlyft: ${lift.name}`}
                exercise={lift}
                state={work[sets.length]}
                onCode={(code) => updateWork(sets.length, { code })}
                onTest={() => test(sets.length)}
                onGiveUp={() => updateWork(sets.length, { outcome: "gaveUp" })}
                next={{ name: "Till nedvarvningen", go: () => goTo(3) }}
              />
            ) : (
              <Cooldown
                time={clock(elapsed)}
                answers={answers}
                work={work}
                onRestart={restart}
              />
            )}
          </div>
        </div>
      </BrowserWindow>

      <p className={styles.note}>
        Uppgifterna är skrivna för prototypen. I det riktiga gymmet kommer de
        från Exercism och testerna körs på min egen dator. Här körs de i din
        webbläsare, och ingenting sparas.
      </p>
    </div>
  );
}

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <section className={styles.view} aria-labelledby="codepump-intro">
      <h2 id="codepump-intro" className={styles.viewHeading}>
        Dagens pass
      </h2>
      <p className={styles.lead}>
        Fyra delar i fast ordning, ungefär 35 minuter. Ingen AI, bara du, en
        editor och testerna.
      </p>
      <ul className={styles.plan} role="list">
        {stages.map((item) => (
          <li key={item.id}>
            <span>{item.name}</span>
            <span className={styles.planTime}>{item.minutes} min</span>
          </li>
        ))}
      </ul>
      <p className={styles.actions}>
        <button
          type="button"
          className={`${shared.pill} ${shared.pillInk}`}
          onClick={onStart}
        >
          Starta passet
        </button>
      </p>
    </section>
  );
}

function Warmup({
  answers,
  setAnswers,
  onNext,
}: {
  answers: WarmupState[];
  setAnswers: (change: (current: WarmupState[]) => WarmupState[]) => void;
  onNext: () => void;
}) {
  const update = (index: number, change: Partial<WarmupState>) =>
    setAnswers((current) =>
      current.map((item, i) => (i === index ? { ...item, ...change } : item)),
    );
  const done = answers.every(
    (answer) => answer.outcome === "right" || answer.outcome === "shown",
  );

  return (
    <section className={styles.view} aria-labelledby="codepump-warmup">
      <h2 id="codepump-warmup" className={styles.viewHeading}>
        Uppvärmning: läs koden
      </h2>
      <p className={styles.lead}>
        Läs koden utan att köra den och skriv vad anropet returnerar.
      </p>
      {warmup.map((question, index) => (
        <WarmupItem
          key={question.call}
          number={index + 1}
          question={question}
          state={answers[index]}
          onType={(typed) => update(index, { typed, outcome: undefined })}
          onCheck={() =>
            update(index, {
              outcome: sameAnswer(answers[index].typed, question.answer)
                ? "right"
                : "wrong",
            })
          }
          onShow={() => update(index, { outcome: "shown" })}
        />
      ))}
      <p className={styles.actions}>
        <button
          type="button"
          className={`${shared.pill} ${shared.pillInk}`}
          onClick={onNext}
          disabled={!done}
        >
          Till seten <span aria-hidden="true">→</span>
        </button>
      </p>
    </section>
  );
}

function WarmupItem({
  number,
  question,
  state,
  onType,
  onCheck,
  onShow,
}: {
  number: number;
  question: WarmupQuestion;
  state: WarmupState;
  onType: (typed: string) => void;
  onCheck: () => void;
  onShow: () => void;
}) {
  const id = useId();
  const settled = state.outcome === "right" || state.outcome === "shown";

  return (
    <div className={styles.question}>
      <pre className={styles.code}>
        <code>{question.code}</code>
      </pre>
      <form
        className={styles.answer}
        onSubmit={(event) => {
          event.preventDefault();
          onCheck();
        }}
      >
        <label htmlFor={id} className={styles.answerLabel}>
          {number}. Vad returnerar <code>{question.call}</code>?
        </label>
        <div className={styles.answerRow}>
          <input
            id={id}
            className={styles.input}
            value={state.typed}
            onChange={(event) => onType(event.target.value)}
            readOnly={settled}
            autoComplete="off"
            spellCheck={false}
          />
          <button
            type="submit"
            className={`${shared.pill} ${shared.pillLine} ${shared.pillSm}`}
            disabled={settled}
          >
            Kontrollera
          </button>
          <button
            type="button"
            className={`${shared.pill} ${shared.pillSoft} ${shared.pillSm}`}
            onClick={onShow}
            disabled={settled}
          >
            Visa svaret
          </button>
        </div>
        <p className={styles.feedback} aria-live="polite">
          {state.outcome === "right" && (
            <span className={styles.ok}>Rätt: {question.answer}</span>
          )}
          {state.outcome === "wrong" && (
            <span className={styles.bad}>Inte riktigt. Läs koden igen.</span>
          )}
          {state.outcome === "shown" && (
            <span>Det riktiga resultatet: {question.answer}</span>
          )}
        </p>
      </form>
    </div>
  );
}

function ExercisePanel({
  heading,
  exercise,
  state,
  onCode,
  onTest,
  onGiveUp,
  next,
}: {
  heading: string;
  exercise: Exercise;
  state: ExerciseState;
  onCode: (code: string) => void;
  onTest: () => void;
  onGiveUp: () => void;
  next: { name: string; go: () => void };
}) {
  const id = useId();
  const passedCount = state.results?.filter((result) => result.passed).length;

  return (
    <section className={styles.view} aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className={styles.viewHeading}>
        {heading}
      </h2>
      <p className={styles.lead}>{exercise.task}</p>

      <div className={styles.workbench}>
        <div className={styles.editor}>
          <label htmlFor={`${id}-code`} className={styles.editorLabel}>
            Din kod <span>· editor utan AI-förslag</span>
          </label>
          <textarea
            id={`${id}-code`}
            className={styles.textarea}
            value={state.code}
            onChange={(event) => onCode(event.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            rows={Math.max(8, exercise.solution.split("\n").length + 2)}
          />
          <p className={styles.editorActions}>
            <button
              type="button"
              className={`${shared.pill} ${shared.pillInk} ${shared.pillSm}`}
              onClick={onTest}
              disabled={state.running}
            >
              {state.running ? "Kör…" : "Kör tester"}
            </button>
            <button
              type="button"
              className={`${shared.pill} ${shared.pillLine} ${shared.pillSm}`}
              onClick={onGiveUp}
              disabled={state.outcome !== undefined}
            >
              Ge upp
            </button>
          </p>
        </div>

        <div className={styles.tests} aria-live="polite">
          <p className={styles.testsHeading}>
            Tester
            {passedCount !== undefined && state.results && (
              <span>
                {" "}
                · {passedCount} av {state.results.length} gick igenom
              </span>
            )}
          </p>
          <ul className={styles.testList} role="list">
            {exercise.cases.map((testCase, index) => {
              const result = state.results?.[index];
              return (
                <li
                  key={testCase.call}
                  className={styles.test}
                  data-state={
                    result ? (result.passed ? "passed" : "failed") : undefined
                  }
                >
                  <span className={styles.testMark} aria-hidden="true">
                    {result ? (result.passed ? "✓" : "✗") : "·"}
                  </span>
                  <span className={styles.testText}>
                    <code>{testCase.call}</code>
                    {result && !result.passed && (
                      <span className={styles.testWhy}>
                        {result.error === undefined
                          ? `väntade ${result.expected}, fick ${result.actual}`
                          : `väntade ${result.expected}. ${result.error}`}
                      </span>
                    )}
                    {result && (
                      <span className={shared.vh}>
                        {result.passed ? "gick igenom" : "gick inte igenom"}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {state.outcome === "passed" && (
        <p className={`${styles.result} ${styles.ok}`}>
          Alla tester gick igenom. Lyftet gick upp.
        </p>
      )}
      {state.outcome === "gaveUp" && (
        <div className={styles.solution}>
          <p className={styles.result}>
            Du gav upp. Läs exempellösningen och jämför med ditt försök.
          </p>
          <pre className={styles.code}>
            <code>{exercise.solution}</code>
          </pre>
        </div>
      )}

      <p className={styles.actions}>
        <button
          type="button"
          className={`${shared.pill} ${shared.pillInk}`}
          onClick={next.go}
          disabled={state.outcome === undefined}
        >
          {next.name} <span aria-hidden="true">→</span>
        </button>
      </p>
    </section>
  );
}

function Cooldown({
  time,
  answers,
  work,
  onRestart,
}: {
  time: string;
  answers: WarmupState[];
  work: ExerciseState[];
  onRestart: () => void;
}) {
  const rightAnswers = answers.filter((a) => a.outcome === "right").length;
  const setsPassed = work
    .slice(0, sets.length)
    .filter((item) => item.outcome === "passed").length;
  const liftOutcome = work[sets.length].outcome;
  const gaveUp = work.filter((item) => item.outcome === "gaveUp").length;
  const levelUp = gaveUp === 0;
  const log = [
    ...exampleLog,
    { week: "v. 49", passes: 1, level: levelUp ? LEVEL + 1 : LEVEL },
  ];

  return (
    <section className={styles.view} aria-labelledby="codepump-cooldown">
      <h2 id="codepump-cooldown" className={styles.viewHeading}>
        Nedvarvning
      </h2>
      <dl className={styles.summary}>
        <div>
          <dt>Tid</dt>
          <dd>{time}</dd>
        </div>
        <div>
          <dt>Uppvärmning</dt>
          <dd>
            {rightAnswers} av {warmup.length} rätt
          </dd>
        </div>
        <div>
          <dt>Set</dt>
          <dd>
            {setsPassed} av {sets.length} klarade
          </dd>
        </div>
        <div>
          <dt>Huvudlyft</dt>
          <dd>{liftOutcome === "passed" ? "Klarat" : "Gav upp"}</dd>
        </div>
      </dl>

      <p className={styles.progress}>
        {levelUp
          ? `Allt gick upp utan att du gav upp. Nästa pass får svårare uppgifter: nivå ${LEVEL + 1}.`
          : `Du gav upp på ${gaveUp === 1 ? "en uppgift" : `${gaveUp} uppgifter`}. Nästa pass stannar på nivå ${LEVEL}.`}
      </p>

      <figure className={styles.log} aria-labelledby="codepump-log">
        <figcaption id="codepump-log" className={styles.logCaption}>
          Träningsloggen · exempel, prototypen sparar ingenting
        </figcaption>
        <table className={styles.logTable}>
          <thead>
            <tr>
              <th scope="col">Vecka</th>
              <th scope="col">Pass</th>
              <th scope="col">Nivå</th>
            </tr>
          </thead>
          <tbody>
            {log.map((row, index) => (
              <tr
                key={row.week}
                data-today={index === log.length - 1 ? "" : undefined}
              >
                <th scope="row">
                  {row.week}
                  {index === log.length - 1 && " (i dag)"}
                </th>
                <td>
                  <span
                    className={styles.logBar}
                    style={{ inlineSize: `${row.passes * 1.5}rem` }}
                    aria-hidden="true"
                  />
                  <span className={styles.logValue}>{row.passes}</span>
                </td>
                <td className={styles.logValue}>{row.level}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figure>

      <p className={styles.actions}>
        <button
          type="button"
          className={`${shared.pill} ${shared.pillLine}`}
          onClick={onRestart}
        >
          Börja om
        </button>
      </p>
    </section>
  );
}
