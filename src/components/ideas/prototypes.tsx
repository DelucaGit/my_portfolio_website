import type { ComponentType } from "react";
import CodePumpPrototype from "./codepump/CodePumpPrototype";

/**
 * The prototype of each idea that has one, by slug. An idea gets its
 * prototype page from `prototype` in the idea data; the build stops if the
 * idea has none listed here.
 */
export const prototypes: Record<string, ComponentType | undefined> = {
  codepump: CodePumpPrototype,
};
