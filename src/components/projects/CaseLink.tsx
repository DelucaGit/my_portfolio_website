import SiteLink from "@/components/SiteLink";
import { ArrowOut } from "@/components/ui/ArrowOut";
import { site } from "@/data/site";
import type { ProjectView } from "@/lib/projects";
import shared from "@/styles/shared.module.css";

type CaseLinkProps = {
  /** The project, as the project layer hands it out. */
  project: Pick<ProjectView, "name" | "caseHref">;
  className?: string;
};

/**
 * The "Läs caset" button to a project's case page, the same wherever a
 * project is shown (the featured card and the split view's preview window).
 * This is the one place to change how the button looks and what it is
 * called: a screen reader reads it out as "Läs caset: TakKoll".
 */
export default function CaseLink({ project, className }: CaseLinkProps) {
  const { readCase } = site.projects.buttons;
  return (
    <SiteLink
      href={project.caseHref}
      className={[shared.pill, shared.pillInk, className]
        .filter(Boolean)
        .join(" ")}
      aria-label={`${readCase}: ${project.name}`}
    >
      {readCase}
      <ArrowOut />
    </SiteLink>
  );
}
