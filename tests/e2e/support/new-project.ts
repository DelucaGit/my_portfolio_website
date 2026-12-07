import { allProjects, type Project } from "./site";

export const NEW_PROJECT_MARK = "Nytt · pågår";

export const NEW_PROJECT_REPOSITORY = "DelucaGit/testbygget";

export const newProject = (): Project => ({
  slug: "nytt-testbygge",
  name: "Testbygget",
  tagline: "Ett projekt som precis har börjat byggas.",
  description: "Ett påhittat projekt som bara finns i testernas kopia av sidan.",
  siteUrl: "",
  githubUrl: `https://github.com/${NEW_PROJECT_REPOSITORY}`,
  buildLog: { repository: NEW_PROJECT_REPOSITORY },
  tags: ["Next.js"],
  madeFor: "own",
  year: Math.max(...allProjects().map((project) => project.year)),
  stack: ["Next.js", "TypeScript"],
  detail: {
    overview: ["Det här är det första som finns att läsa om Testbygget."],
    seo: { description: "Testbygget, ett nytt projekt utan bild." },
  },
});

export const landscapeName = (project: Project) =>
  `Målat landskap, ännu ingen bild av ${project.name}`;
