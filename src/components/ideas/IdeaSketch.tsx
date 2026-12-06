import type { IdeaSketchView } from "@/lib/ideas";
import styles from "./Ideas.module.css";
import { sketches } from "./sketches";

/**
 * A sketch of an idea's user interface: a still picture built in HTML and
 * CSS, so it follows the theme. Screen readers get it as one image with the
 * sketch's description.
 */
export default function IdeaSketch({ sketch }: { sketch: IdeaSketchView }) {
  const Sketch = sketches[sketch.slug];
  if (!Sketch) {
    throw new Error(
      `The idea "${sketch.slug}" has a sketch in the data, but none is listed in src/components/ideas/sketches.tsx.`,
    );
  }

  return (
    <figure className={styles.sketch}>
      <div role="img" aria-label={sketch.alt}>
        <Sketch />
      </div>
      <figcaption className={styles.sketchCaption}>{sketch.caption}</figcaption>
    </figure>
  );
}
