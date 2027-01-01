// Require the site to resolve packages through their published entry points.
import fs from "node:fs";
import path from "node:path";

import { workspaceModules } from "@automovie/config/workspace-modules";

import { websiteImportViolations } from "../src/workspace/importViolations";

const root: string = path.resolve(__dirname, "..", "..");

/** Published package entry specifiers, from each published manifest's exports. */
const PUBLISHED: ReadonlySet<string> = new Set(
  fs
    .readdirSync(path.join(root, "packages"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(root, "packages", entry.name, "package.json"))
    .filter((file) => fs.existsSync(file))
    .map((file) => JSON.parse(fs.readFileSync(file, "utf8")) as {
      name: string;
      private?: boolean;
      publishConfig?: { exports?: Record<string, unknown> };
    })
    .filter((manifest) => manifest.private !== true)
    .flatMap((manifest) =>
      Object.keys(manifest.publishConfig?.exports ?? {}).map((entry) =>
        entry === "." ? manifest.name : `${manifest.name}/${entry.slice(2)}`,
      ),
    ),
);

/** Private workspace tooling, allowed only to scripts, tests and build helpers. */
const TOOLING: ReadonlySet<string> = new Set(
  ["website", "config"].flatMap((member: string): string[] =>
    workspaceModules(path.join(root, member)).map(
      ({ specifier }): string => specifier,
    ),
  ),
);

const violations: string[] = websiteImportViolations(
  path.join(root, "website"),
  path.join(root, "packages"),
  PUBLISHED,
  TOOLING,
);
if (violations.length) {
  console.error(
    "The site imports a package outside its published entry points:\n" +
      violations.map((violation) => "  " + violation).join("\n"),
  );
  process.exit(1);
}
console.log("imports: only names the packages publish");
