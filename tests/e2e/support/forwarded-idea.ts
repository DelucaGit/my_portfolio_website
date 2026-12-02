import { allProjects, type Project } from "./site";

export function ideaThatBecameAProject(): Project {
  const oldest = allProjects().at(-1);
  if (!oldest) throw new Error("forwarded-idea: there are no projects");
  return oldest;
}

export const forwardedIdeaAddress = (project: Project) =>
  `/ideer/${project.slug}/`;

export const projectAddress = (project: Project) =>
  `/projects/${project.slug}/`;
