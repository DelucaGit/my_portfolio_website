import { BrowserWindow } from "@/components/ui/BrowserWindow";
import styles from "./CodePump.module.css";

const stages = [
  { name: "Uppvärmning", state: "done" },
  { name: "Set", state: "now" },
  { name: "Huvudlyft" },
  { name: "Nedvarvning" },
] as const;

const tests = [
  { call: "isLeapYear(2024)", passed: true },
  { call: "isLeapYear(2023)", passed: true },
  { call: "isLeapYear(2000)", passed: true },
  {
    call: "isLeapYear(1900)",
    passed: false,
    why: "väntade false, fick true",
  },
];

/**
 * A still picture of CodePump in the middle of a pass: the second set, with
 * the editor and the tests side by side. Nothing in it can be used; the
 * buttons are drawn, not real.
 */
export default function CodePumpSketch() {
  return (
    <BrowserWindow title="localhost:3000 · CodePump" note="JavaScript">
      <div className={styles.app}>
        <div className={styles.top}>
          <p className={styles.pass}>
            Pass 15 <span>· nivå 3</span>
          </p>
          <p className={styles.timer}>12:47</p>
        </div>

        <ol className={styles.stages}>
          {stages.map((stage, index) => (
            <li
              key={stage.name}
              className={styles.stage}
              data-state={"state" in stage ? stage.state : undefined}
            >
              <span className={styles.stageNumber}>
                {String(index + 1).padStart(2, "0")}
              </span>
              {stage.name}
            </li>
          ))}
        </ol>

        <div className={styles.body}>
          <p className={styles.viewHeading}>Set 2 av 3: Skottår</p>
          <p className={styles.lead}>
            Skriv isLeapYear(year). Ett år är skottår om det är delbart med 4,
            utom om det är delbart med 100 men inte med 400.
          </p>

          <div className={styles.workbench}>
            <div className={styles.editor}>
              <p className={styles.label}>
                Din kod <span>· editor utan AI-förslag</span>
              </p>
              <pre className={styles.code}>
                <span className={styles.k}>function</span> isLeapYear(year) {"{"}
                {"\n  "}
                <span className={styles.k}>if</span> (year % 4 !=={" "}
                <span className={styles.n}>0</span>){" "}
                <span className={styles.k}>return</span>{" "}
                <span className={styles.n}>false</span>;{"\n  "}
                <span className={styles.k}>return</span>{" "}
                <span className={styles.n}>true</span>;{"\n"}
                {"}"}
                <span className={styles.caret} />
              </pre>
              <p className={styles.buttons}>
                <span className={`${styles.button} ${styles.buttonInk}`}>
                  Kör tester
                </span>
                <span className={styles.button}>Ge upp</span>
              </p>
            </div>

            <div className={styles.tests}>
              <p className={styles.label}>
                Tester <span>· 3 av 4 gick igenom</span>
              </p>
              <ul className={styles.testList}>
                {tests.map((test) => (
                  <li
                    key={test.call}
                    className={styles.test}
                    data-state={test.passed ? "passed" : "failed"}
                  >
                    <span className={styles.testMark}>
                      {test.passed ? "✓" : "✗"}
                    </span>
                    <span className={styles.testText}>
                      <code>{test.call}</code>
                      {test.why && (
                        <span className={styles.testWhy}>{test.why}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </BrowserWindow>
  );
}
