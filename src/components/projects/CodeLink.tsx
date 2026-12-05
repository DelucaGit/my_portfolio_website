import SiteLink from "@/components/SiteLink";
import { ArrowOut } from "@/components/ui/ArrowOut";
import { site } from "@/data/site";
import type { ProjectView } from "@/lib/projects";
import shared from "@/styles/shared.module.css";

/**
 * "pill" (the default) is a button with a line around it, as on the case
 * page. "text" is a plain link with an arrow, as in the split view's preview
 * window, where `className` gives it its look.
 */
type CodeLinkProps = {
  /** The project, as the project layer hands it out. */
  project: Pick<ProjectView, "name" | "githubUrl">;
} & ({ look?: "pill" } | { look: "text"; className: string });

/**
 * The "Kod på GitHub" link to a project's code, the same wherever a project
 * is shown (the split view's preview window and the case page). This is the
 * one place to change what the link is called: a screen reader reads it out
 * as "Kod på GitHub: TakKoll". With no code on GitHub nothing is rendered.
 */
export default function CodeLink(props: CodeLinkProps) {
  const { project } = props;
  if (!project.githubUrl) return null;
  const { code } = site.projects.buttons;
  const label = `${code}: ${project.name}`;

  if (props.look === "text") {
    return (
      <SiteLink
        href={project.githubUrl}
        external
        className={props.className}
        aria-label={label}
      >
        {code} <span aria-hidden="true">↗</span>
      </SiteLink>
    );
  }

  return (
    <SiteLink
      href={project.githubUrl}
      external
      className={`${shared.pill} ${shared.pillLine}`}
      aria-label={label}
    >
      {code}
      <ArrowOut />
    </SiteLink>
  );
}
