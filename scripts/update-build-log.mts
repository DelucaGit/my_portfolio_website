import { resolve } from "node:path";
import { projects } from "../src/data/projects.ts";
import { updateBuildLog } from "./build-log.mts";

const BUILD_LOG_FILE = resolve(
  import.meta.dirname,
  "..",
  "src",
  "data",
  "build-log.json",
);

const token = process.env.BUILD_LOG_TOKEN;
if (!token) {
  console.error(
    "Set BUILD_LOG_TOKEN to a GitHub token that can read the pull requests of every repository with a build log.",
  );
  process.exit(1);
}

try {
  const { changed } = await updateBuildLog({
    projects,
    file: BUILD_LOG_FILE,
    token,
    fetch,
  });
  console.log(
    changed
      ? "The build log was updated."
      : "Nothing new was merged: the build log is unchanged.",
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  console.error("Nothing was written: the build log is as it was.");
  process.exit(1);
}
