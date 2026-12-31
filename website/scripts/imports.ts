// Require the site to resolve packages through their entry points.
import path from "node:path";

import { workspaceModules } from "@automovie/config/workspace-modules";

import { websiteImportViolations } from "../src/workspace/importViolations";

const root: string = path.resolve(__dirname, "..", "..");

/**
 * Every name that a package the site can reach publishes. A program
 * calls each function of the shared tooling by its own entry.
 */
const PUBLISHED: ReadonlySet<string> = new Set(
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
);
if (violations.length) {
  console.error(
    "The site imports a package outside its public entry points:\n" +
      violations.map((violation) => "  " + violation).join("\n"),
  );
  process.exit(1);
}
console.log("imports: only names the packages publish");
