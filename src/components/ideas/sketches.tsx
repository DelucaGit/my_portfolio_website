import type { ComponentType } from "react";
import CodePumpSketch from "./codepump/CodePumpSketch";

/**
 * The sketch of each idea that has one, by slug. An idea shows its sketch
 * when it has `sketch` in the data; the build stops if none is listed here.
 */
export const sketches: Record<string, ComponentType | undefined> = {
  codepump: CodePumpSketch,
};
