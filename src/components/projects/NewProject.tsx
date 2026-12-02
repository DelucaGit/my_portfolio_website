import { PaintedScene } from "@/components/ui/Painting";
import { site } from "@/data/site";
import type { PaintingPalette } from "@/lib/projects";
import shared from "@/styles/shared.module.css";
import styles from "./NewProject.module.css";

const copy = site.projects.newProject;

export function NewProjectMark() {
  return <span className={`${styles.mark} ${shared.mono}`}>{copy.mark}</span>;
}

type NewProjectLandscapeProps = {
  name: string;
  palette: PaintingPalette;
  rounded?: boolean;
  className?: string;
};

export function NewProjectLandscape({
  name,
  palette,
  rounded = false,
  className,
}: NewProjectLandscapeProps) {
  return (
    <div
      role="img"
      aria-label={`${copy.landscape} ${name}`}
      className={[styles.landscape, className].filter(Boolean).join(" ")}
    >
      <PaintedScene palette={palette} rounded={rounded} className={styles.fill} />
    </div>
  );
}
