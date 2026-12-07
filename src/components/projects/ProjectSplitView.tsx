import type { ReactNode } from "react";
import type { ProjectView } from "@/lib/projects";
import ProjectSplitViewClient from "./ProjectSplitViewClient";

/** The fields of a project view that the split view shows. */
const SPLIT_VIEW_FIELDS = [
  "slug",
  "name",
  "year",
  "tagline",
  "caseHref",
  "host",
  "site",
  "githubUrl",
  "preview",
  "isNew",
  "madeFor",
  "landscape",
  "facts",
] as const satisfies readonly (keyof ProjectView)[];

/**
 * What the split view shows of a project, and so all of it that reaches the
 * browser: no walkthrough, no main picture.
 */
export type SplitViewProject = Pick<ProjectView, (typeof SPLIT_VIEW_FIELDS)[number]
>;

/** Only the named fields of a value. */
function pick<T, K extends keyof T>(from: T, fields: readonly K[]): Pick<T, K> {
  const picked: Partial<Pick<T, K>> = {};
  for (const field of fields) picked[field] = from[field];
  return picked as Pick<T, K>;
}

function toSplitViewProject(view: ProjectView): SplitViewProject {
  return pick(view, SPLIT_VIEW_FIELDS);
}

type ProjectSplitViewProps = {
  /** The projects, in the order they are listed. */
  projects: ProjectView[];
  /** The name of the list for screen readers, for example "Fler projekt". */
  label: string;
  /** Shown above the list, in the list's column: usually a heading. */
  header?: ReactNode;
  /** Shown under the list, in the list's column: usually a link onwards. */
  footer?: ReactNode;
};

/**
 * The split view: a list of projects and a preview window.
 *
 * From 1024 px the names stand large on the left and one window on the right
 * stays under the menu and shows the active project: screenshot, facts and
 * buttons. The active project follows the scroll, the pointer and the
 * keyboard. Below 1024 px every project is a row with a small screenshot.
 *
 * It knows nothing about the page it is on: give it any ordered list of
 * projects. The names and links are in the HTML from the start, so the list
 * works without JavaScript. Each project reaches the browser as only the
 * part of the project view (`SPLIT_VIEW_FIELDS`) the split view shows, never
 * as the whole view.
 */
export default function ProjectSplitView({
  projects,
  label,
  header,
  footer,
}: ProjectSplitViewProps) {
  if (projects.length === 0) return null;
  return (
    <ProjectSplitViewClient
      projects={projects.map(toSplitViewProject)}
      label={label}
      header={header}
      footer={footer}
    />
  );
}
