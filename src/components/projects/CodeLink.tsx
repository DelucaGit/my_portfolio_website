import SiteLink from "@/components/SiteLink";
import { ArrowOut } from "@/components/ui/ArrowOut";
import { site } from "@/data/site";
import type { ProjectView } from "@/lib/projects";
import shared from "@/styles/shared.module.css";

type CodeLinkProps = {
  /** The project, as the project layer hands it out. */
  project: Pick<ProjectView, "name" | "githubUrl">;
  /**
   * "pill" (the default) is a button with a line around it, as on the case
   * page. "text" is a plain link with an arrow, as in the split view's
   * preview window, where `className` gives it its look.
   */
  look?: "pill" | "text";
  className?: string;
};

/**
 * The "Kod på GitHub" link to a project's code, the same wherever a project
 * is shown (the split view's preview window and the case page). This is the
 * one place to change what the link is called: a screen reader reads it out
 * as "Kod på GitHub: TakKoll". With no code on GitHub nothing is rendered.
 */
export default function CodeLink({
  project,
  look = "pill",
  className,
}: CodeLinkProps) {
  if (!project.githubUrl) return null;
  const { code } = site.projects.buttons;
  const label = `${code}: ${project.name}`;

  if (look === "text") {
    return (
      <SiteLink
        href={project.githubUrl}
        external
        className={className}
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
      className={[shared.pill, shared.pillLine, className]
        .filter(Boolean)
        .join(" ")}
      aria-label={label}
    >
      {code}
      <ArrowOut />
    </SiteLink>
  );
}
