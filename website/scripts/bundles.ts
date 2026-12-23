// Keep motion and Human out of initial page and player chunks.
//
//   pnpm run bundles     (after `next build`; `build` runs it)
//
// The landing page, the docs, the scene gallery and a scene's page, the
// motion catalogue and a motion's page, and the archetypes read baked takes
// and load computation only when requested. Check both the initial chunks
// and the player against package-specific string literals that survive minification.
import fs from "node:fs";
import path from "node:path";

/** The routes that must not carry the packages, as Next's manifest names them. */
const ROUTES: readonly string[] = [
  "/(docs)/[[...mdxPath]]/page",
  "/(docs)/scenes/page",
  "/(docs)/scenes/[id]/page",
  "/(docs)/gallery/page",
  "/(docs)/motions/page",
  "/(docs)/motions/[name]/page",
  "/(docs)/archetypes/page",
];

/** A string literal only each package holds, from an error it throws. */
const MARKERS: Readonly<Record<string, string>> = {
  "@automovie/motions": "An overlay must belong to its carrier's performer.",
  "@automovie/human": "Common and head source stature arithmetic disagree",
};

/** A string the chunk that draws a computed take holds, from an error it throws. */
const PLAYER: string = "The packages refused the scene";

const next: string = path.resolve(__dirname, "..", ".next");
const manifest: { pages: Record<string, string[]> } = JSON.parse(
  fs.readFileSync(path.join(next, "app-build-manifest.json"), "utf8"),
);
function read(file: string): string {
  return fs.readFileSync(path.join(next, file), "utf8");
}

// The chunks to check: each route's own, and the player's.
const chunks: Map<string, string> = new Map();
for (const route of ROUTES) {
  const files: string[] | undefined = manifest.pages[route];
  if (files === undefined)
    throw new Error(`The build has no route ${route}; update scripts/bundles.ts`);
  for (const file of files) if (file.endsWith(".js")) chunks.set(file, route);
}
const all: string[] = fs
  .readdirSync(path.join(next, "static", "chunks"), { recursive: true })
  .map((file: string | Buffer): string =>
    path.join("static", "chunks", String(file)).replaceAll("\\", "/"),
  )
  .filter((file: string): boolean => file.endsWith(".js"));
const players: string[] = all.filter((file: string): boolean =>
  read(file).includes(PLAYER),
);
if (players.length === 0)
  throw new Error("No chunk draws a computed take; update scripts/bundles.ts");
for (const file of players) chunks.set(file, "the take player");

const violations: string[] = [];
for (const [file, owner] of chunks) {
  const text: string = read(file);
  for (const [name, marker] of Object.entries(MARKERS))
    if (text.includes(marker))
      violations.push(`${owner}: ${file} carries ${name}`);
}
if (violations.length !== 0) {
  console.error(
    "An initial page or player chunk includes motion or Human code:\n" +
      violations.map((line: string): string => `  ${line}`).join("\n"),
  );
  process.exit(1);
}
console.log(
  `bundles: ${chunks.size} chunks of ${ROUTES.length} routes and the player carry neither package`,
);
