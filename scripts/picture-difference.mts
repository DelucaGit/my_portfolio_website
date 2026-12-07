// How much of a picture has changed: the picture check
// (npm run refresh:pictures -- --check) compares today's main picture with
// a new shot of the live site.
import sharp from "sharp";

/**
 * How far a pixel's colour may move, on any of red, green and blue (0-255),
 * and still count as the same: JPEG and WebP shift colours a few steps each
 * time a picture is saved, which is not a change on the site.
 */
export const PIXEL_TOLERANCE = 24;

/**
 * The share of changed pixels from which a project's site counts as
 * changed. Measured on 7 December 2026 with PIXEL_TOLERANCE 24:
 *
 *   - Unchanged: the same site shot twice in a row gave 0.00 % on 8 of the
 *     9 sites that answered; stadkoll gave 19.7 % once and 0.00 % when run
 *     again (its start page shows the latest blog post, so it can move). One shot
 *     scaled with another kernel and saved as JPEG against WebP gave
 *     0.2-0.7 %; the whole page moved one pixel sideways gave 1.2-4.0 %.
 *   - Changed (today's main picture against the live site): zenith-kampsport
 *     10.0 % (a waiting-list box added under the buttons), fcvaxjo-reborn
 *     31.2 %, shanasheel 67.0 %, bilservicekoll 57.8 %, scooterkoll 81.3 %,
 *     takkoll 82.9 %, ventilationskoll 91.1 %, stadkoll 93.3 %, halimapearl
 *     100 %.
 *
 * 5 % sits above the noise and a one-pixel shift, and under the smallest
 * real change seen. A new number or word on the page stays well under it.
 */
export const CHANGE_THRESHOLD = 0.05;

/** The colour values of a picture, three bytes (red, green, blue) a pixel. */
async function pixels(file: Buffer, size?: { width: number; height: number }) {
  let picture = sharp(file).flatten({ background: "#ffffff" });
  if (size) picture = picture.resize({ ...size, fit: "fill" });
  return picture.removeAlpha().raw().toBuffer({ resolveWithObject: true });
}

/**
 * The share of pixels, from 0 to 1, whose colour differs by more than
 * `PIXEL_TOLERANCE` between the two pictures. `after` is first scaled to
 * the size of `before`.
 */
export async function changedShare(
  before: Buffer,
  after: Buffer,
): Promise<number> {
  const old = await pixels(before);
  const now = await pixels(after, old.info);
  const differs = (at: number) =>
    Math.abs(old.data[at] - now.data[at]) > PIXEL_TOLERANCE;
  let changed = 0;
  for (let at = 0; at < old.data.length; at += 3) {
    if (differs(at) || differs(at + 1) || differs(at + 2)) changed++;
  }
  return changed / (old.info.width * old.info.height);
}
