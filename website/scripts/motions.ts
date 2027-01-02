// Play every example of the motion gallery once and write what a browser needs
// to draw it into `public/baked/motions/`, which git ignores.
//
//   pnpm run motions [<id>...]
//
// A visitor's browser only draws the prepared poses. `build:export` runs this
// before `next build` copies `public/`. Name examples to prepare only those.
import { MOTIONS } from "../src/showcase/catalog/MOTIONS";
import { RECIPES } from "../src/showcase/catalog/RECIPES";
import { prepareMotion } from "../src/showcase/runtime/prepareMotion";
import { reportSiteFailure } from "../src/smoke/siteFailure";
import { exportMotion } from "./exportMotion";

async function main(): Promise<void> {
  const only: readonly string[] = process.argv.slice(2);
  for (const id of only)
    if (!MOTIONS.some((motion): boolean => motion.id === id)) throw new Error(`No example is called ${id}`);
  for (const { id } of MOTIONS) {
    if (only.length !== 0 && !only.includes(id)) continue;
    try {
      const started = Date.now();
      await exportMotion(id, prepareMotion(id, await RECIPES[id]()), started);
    } catch (error) {
      reportSiteFailure({ type: "motion", id });
      throw error;
    }
  }
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
