import fs from "node:fs";
import path from "node:path";

const IMPORT: RegExp =
  /(?:from\s+|import\s*\(\s*|require\s*\(\s*|import\s+)["']([^"']+)["']/g;

const SKIPPED: ReadonlySet<string> = new Set([
  "node_modules",
  ".next",
  ".next-workspace",
  "out",
  ".shots",
]);

/**
 * List imports in a website tree that reach into package sources or name an
 * unpublished package entry.
 *
 * @param websiteRoot The site folder to scan.
 * @param packagesRoot The workspace packages folder.
 * @param published The package specifiers that the site may import.
 * @returns One sentence for each offending file and specifier.
 */
export function websiteImportViolations(
  websiteRoot: string,
  packagesRoot: string,
  published: ReadonlySet<string>,
): string[] {
  const packages: string = path.resolve(packagesRoot);
  const violations: string[] = [];
  for (const file of walk(path.resolve(websiteRoot))) {
    const text: string = fs.readFileSync(file, "utf8");
    const consumer: string = path.relative(path.dirname(websiteRoot), file).replaceAll("\\", "/");
    for (const match of text.matchAll(IMPORT)) {
      const specifier: string = match[1]!;
      const deepPackageImport: boolean =
        /^@automovie\/[^/]+\/./u.test(specifier) && !published.has(specifier);
      const resolved: string | null = specifier.startsWith(".")
        ? path.resolve(path.dirname(file), specifier)
        : null;
      const reachesPackage: boolean =
        resolved !== null &&
        (resolved === packages || resolved.startsWith(packages + path.sep));
      if (deepPackageImport || reachesPackage)
        violations.push(consumer + ": " + specifier);
    }
  }
  return violations;
}

function walk(directory: string): string[] {
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .flatMap((entry: fs.Dirent): string[] => {
      const full: string = path.join(directory, entry.name);
      if (entry.isDirectory())
        return SKIPPED.has(entry.name) ? [] : walk(full);
      return /\.(ts|tsx|mts|js|jsx|mjs|mdx)$/u.test(entry.name) ? [full] : [];
    });
}
