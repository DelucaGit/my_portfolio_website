import type { Project } from "@/data/projects";
import { getBuildInputs } from "./build-inputs";
import type { WalkthroughFilms } from "./project-files";

/**
 * What a recording wrote for one project: the film's length and its steps.
 * `npm run record:walkthrough -- <slug>` writes it to
 * src/data/walkthroughs.json, next to the films it puts in
 * public/walkthroughs/. Nobody edits the file by hand.
 */
export type RecordedWalkthrough = {
  /** Length of the film in seconds */
  duration: number;
  steps: WalkthroughStep[];
};

/** src/data/walkthroughs.json: one recording per slug. */
export type WalkthroughFile = Record<string, RecordedWalkthrough>;

export type WalkthroughStep = {
  /** The second the step starts */
  at: number;
  /** What the visitor sees happen, in Swedish */
  text: string;
};

/** A recorded walkthrough, ready to play: the files plus what happens when. */
export type Walkthrough = WalkthroughFilms & RecordedWalkthrough;

function recordingOf(project: Project): RecordedWalkthrough | undefined {
  return getBuildInputs().walkthroughs[project.slug];
}

/** True when the project's site has been recorded. */
export function hasWalkthrough(project: Project): boolean {
  return recordingOf(project) !== undefined;
}

/**
 * The project's recorded walkthrough, or null when it has none (the caller
 * then shows the project's screenshot).
 */
export function getWalkthrough(
  project: Project,
  films: WalkthroughFilms | null,
): Walkthrough | null {
  const recording = recordingOf(project);
  if (!recording || !films) return null;
  return {
    ...films,
    duration: recording.duration,
    steps: recording.steps.map(({ at, text }) => ({ at, text })),
  };
}
