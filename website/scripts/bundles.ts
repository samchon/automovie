// Keep the engine out of what a page loads before the reader asks for a take.
//
//   pnpm run bundles     (after `next build`; `build` runs it)
//
// Each page reads baked takes and loads computation only when requested. The
// build records the sources of every file it writes, and this check looks for a
// workspace package among the sources of each route's own files.
import fs from "node:fs";
import path from "node:path";

import { firstLoadViolations } from "../src/workspace/firstLoadViolations";
import type { IChunkModules } from "../src/workspace/recordChunkModules";
import { workspaceBundles } from "../src/workspace/workspaceBundles";

/** What every route may load at once: the reader of a baked take, and the types and rotations it needs. */
const ALLOWED: ReadonlySet<string> = new Set([
  "@automovie/gallery/page",
  "@automovie/geometry",
  "@automovie/interface",
]);

/** What one route may load at once besides: the page that measures a photo. */
const ROUTE_ALLOWED: Readonly<Record<string, readonly string[]>> = {
  "/(docs)/human/photo/page": [
    "@automovie/recovery",
    "@automovie/recovery/photo",
  ],
};

const site: string = path.resolve(__dirname, "..");
const next: string = path.join(site, ".next");
const { pages }: { pages: Record<string, string[]> } = JSON.parse(
  fs.readFileSync(path.join(next, "app-build-manifest.json"), "utf8"),
);
const modules: IChunkModules = JSON.parse(
  fs.readFileSync(path.join(next, "chunk-modules.json"), "utf8"),
);
for (const route of Object.keys(ROUTE_ALLOWED))
  if (pages[route] === undefined)
    throw new Error(`The build has no route ${route}; update scripts/bundles.ts`);

const violations: string[] = firstLoadViolations({
  routes: pages,
  modules,
  bundles: workspaceBundles(site),
  allowed: ALLOWED,
  routeAllowed: ROUTE_ALLOWED,
});
if (violations.length !== 0) {
  console.error(
    "The first load of a page carries a package that it should load on demand:\n" +
      violations.map((line: string): string => `  ${line}`).join("\n"),
  );
  process.exit(1);
}
console.log(
  `bundles: the first load of ${Object.keys(pages).length} routes carries no engine package`,
);
