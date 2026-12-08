import { BrowserWindow } from "@/components/ui/BrowserWindow";
import styles from "./Podium.module.css";

/**
 * Podium's sketch is a screenshot of the throwaway Electron prototype, not a
 * drawing: the prototype already shows the three panels as they are meant to
 * look. The picture's description is the sketch's alt in the idea data, so
 * the image itself is empty for screen readers.
 */
export default function PodiumSketch() {
  return (
    <BrowserWindow title="Podium" note="Prototyp">
      {/* The site is a static export, so next/image cannot optimise it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.screenshot}
        src="/ideas/podium-prototyp.png"
        alt=""
        width={1484}
        height={835}
        loading="lazy"
      />
    </BrowserWindow>
  );
}
