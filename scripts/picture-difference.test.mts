import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { CHANGE_THRESHOLD, changedShare } from "./picture-difference.mts";

/**
 * How much of a picture has changed, with made-up pictures: plain colours
 * and stripes, so the expected share can be counted by hand.
 */

type Colour = { r: number; g: number; b: number };
const GREY: Colour = { r: 128, g: 128, b: 128 };
const RED: Colour = { r: 220, g: 0, b: 0 };

/** A picture of one colour, as a PNG file. */
function plain(width: number, height: number, colour: Colour) {
  return sharp({ create: { width, height, channels: 3, background: colour } })
    .png()
    .toBuffer();
}

/** A grey picture whose top `rows` rows are another colour. */
async function topRows(
  width: number,
  height: number,
  rows: number,
  colour: Colour,
) {
  const top = await plain(width, rows, colour);
  return sharp(await plain(width, height, GREY))
    .composite([{ input: top, left: 0, top: 0 }])
    .png()
    .toBuffer();
}

test("the same picture twice has not changed", async () => {
  const picture = await plain(100, 50, GREY);

  assert.equal(await changedShare(picture, picture), 0);
});

test("the share is the part of the pixels whose colour has changed", async () => {
  // 10 of 50 rows are red instead of grey: a fifth of the picture.
  const before = await plain(100, 50, GREY);
  const after = await topRows(100, 50, 10, RED);

  assert.equal(await changedShare(before, after), 0.2);
});

test("a colour a little off counts as unchanged, a clearly other colour as changed", async () => {
  // Compressed pictures (JPEG, WebP) shift colours a few steps; a step of
  // 6 on each channel is such noise, a step of 60 is a new colour.
  const before = await plain(100, 50, GREY);
  const nudged = await plain(100, 50, { r: 134, g: 122, b: 134 });
  const other = await plain(100, 50, { r: 188, g: 128, b: 128 });

  assert.equal(await changedShare(before, nudged), 0);
  assert.equal(await changedShare(before, other), 1);
});

test("the same page saved as JPEG and as WebP stays under the threshold", async () => {
  // Stripes with sharp edges, where compression smudges the most.
  const width = 400;
  const height = 200;
  const stripes = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 3;
      const dark = Math.floor(x / 10) % 2 === 0;
      stripes.fill(dark ? 30 : 230, at, at + 3);
      if (y < 40) stripes[at] = 200;
    }
  }
  const raw = { raw: { width, height, channels: 3 as const } };
  const jpeg = await sharp(stripes, raw).jpeg({ quality: 80 }).toBuffer();
  const webp = await sharp(stripes, raw).webp().toBuffer();

  assert.ok((await changedShare(jpeg, webp)) < CHANGE_THRESHOLD);
});

test("a new picture of another size is scaled to the old one's size first", async () => {
  // Twice as large, with the same top fifth red: still a fifth.
  const before = await plain(100, 50, GREY);
  const after = await topRows(200, 100, 20, RED);

  assert.equal(await changedShare(before, after), 0.2);
});
