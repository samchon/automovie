// Require the site to resolve packages through their entry points.
import fs from "node:fs";
import path from "node:path";

import { workspaceModules } from "@automovie/config/workspace-modules";

const root: string = path.resolve(__dirname, "..", "..");
const packages: string = path.resolve(root, "packages");
const IMPORT: RegExp =
  /(?:from\s+|import\s*\(\s*|require\s*\(\s*|import\s+)["']([^"']+)["']/g;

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
const skippedDirectories = new Set([
  "node_modules",
  ".next",
  ".next-workspace",
  "out",
  ".shots",
]);
function walk(directory: string): string[] {
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .flatMap((entry: fs.Dirent): string[] => {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory())
        return skippedDirectories.has(entry.name) ? [] : walk(full);
      return /\.(ts|tsx|mts|js|jsx|mjs|mdx)$/.test(entry.name) ? [full] : [];
    });
}

const violations: string[] = [];
for (const file of walk(path.join(root, "website"))) {
  if (file === __filename) continue;
  const text = fs.readFileSync(file, "utf8");
  const consumer = path.relative(root, file).replace(/\\/g, "/");
  for (const match of text.matchAll(IMPORT)) {
    const specifier = match[1]!;
    const deepPackageImport =
      /^@automovie\/[^/]+\/./.test(specifier) && !PUBLISHED.has(specifier);
    const resolved = specifier.startsWith(".")
      ? path.resolve(path.dirname(file), specifier)
      : null;
    const reachesPackage =
      resolved !== null &&
      (resolved === packages || resolved.startsWith(packages + path.sep));
    if (deepPackageImport || reachesPackage) {
      violations.push(consumer + ": " + specifier);
    }
  }
}
if (violations.length) {
  console.error(
    "The site imports a package outside its public entry points:\n" +
      violations.map((violation) => "  " + violation).join("\n"),
  );
  process.exit(1);
}
console.log("imports: only names the packages publish");
