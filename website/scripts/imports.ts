// Require website and gallery consumers to resolve packages through their entry points.
import fs from "node:fs";
import path from "node:path";

import { workspaceModules } from "@automovie/config/workspace-modules";

const root: string = path.resolve(__dirname, "..", "..");
const packages: string = path.resolve(root, "packages");
const IMPORT: RegExp =
  /(?:from\s+|import\s*\(\s*|require\s*\(\s*|import\s+)["']([^"']+)["']/g;

/**
 * Every name that a package these consumers can reach publishes. A program
 * calls each function of the shared tooling by its own entry.
 */
const PUBLISHED: ReadonlySet<string> = new Set(
  ["website", "gallery", "config"].flatMap((member: string): string[] =>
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
      return /\.(ts|tsx|js|jsx|mjs|mdx)$/.test(entry.name) ? [full] : [];
    });
}

const consumers: string[] = ["website", "gallery"].flatMap((directory) =>
  walk(path.join(root, directory)),
);
const violations: string[] = [];
for (const file of consumers) {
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
    "The site or gallery imports a package outside its public entry points:\n" +
      violations.map((violation) => "  " + violation).join("\n"),
  );
  process.exit(1);
}
console.log("imports: only names the packages publish");
