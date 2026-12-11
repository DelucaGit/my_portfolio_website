import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { projects } from "../src/data/projects.ts";
import { CAPTURE_RECIPES, KEPT_AS_THEY_ARE } from "./capture-recipes.mts";
import { retakePictures, type ShotRequest } from "./project-pictures.mts";

/**
 * The real recipes against the real projects and the pictures in the
 * repository. The browser is made up: every shot is a plain grey picture of
 * the size the window gives, so nothing is visited and no picture in the
 * repository is touched (the run writes to a copy).
 */

const ROOT = resolve(import.meta.dirname, "..");

const liveProjects = projects.filter(
  (project) =>
    project.siteUrl && project.siteStatus !== "ended" && project.image,
);

async function greyShot({ window, scale }: ShotRequest) {
  return sharp({
    create: {
      width: Math.floor(window.width * scale),
      height: Math.floor(window.height * scale),
      channels: 3,
      background: { r: 128, g: 128, b: 128 },
    },
  })
    .png()
    .toBuffer();
}

async function describe(path: string) {
  const { format, width, height } = await sharp(path).metadata();
  return { format, width, height };
}

test("every project with a live site has a recipe, or keeps its pictures on purpose", () => {
  const withoutRecipe = liveProjects
    .map((project) => project.slug)
    .filter((slug) => !(slug in CAPTURE_RECIPES));

  assert.deepEqual(withoutRecipe.sort(), [...KEPT_AS_THEY_ARE].sort());
});

test("every recipe gives a main picture of today's size and format", async () => {
  const copy = await mkdtemp(join(tmpdir(), "capture-recipes-"));
  for (const project of liveProjects) {
    const folder = join(copy, "public", "projects", project.slug);
    await mkdir(folder, { recursive: true });
    await copyFile(
      join(ROOT, "public", "projects", project.slug, project.image!),
      join(folder, project.image!),
    );
  }

  const report = await retakePictures({
    projects,
    recipes: CAPTURE_RECIPES,
    root: copy,
    takeShot: greyShot,
    console: { log() {} },
  });

  const retaken = report.filter((result) => result.status === "retaken");
  assert.equal(retaken.length, Object.keys(CAPTURE_RECIPES).length);
  for (const { slug } of retaken) {
    const image = projects.find((project) => project.slug === slug)!.image!;
    assert.deepEqual(
      await describe(join(copy, "public", "projects", slug, image)),
      await describe(join(ROOT, "public", "projects", slug, image)),
      slug,
    );
  }
});
