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

/** Tooling files may use private workspace packages; site pages may not. */
function isToolingFile(consumer: string): boolean {
  return /^(?:scripts\/|lint\.config\.|src\/workspace\/|.*\.test\.(?:ts|tsx)$)/u.test(consumer);
}

/**
 * List imports in a website tree that reach into package sources, name an
 * unpublished package entry, or use private tooling from a site page.
 *
 * @param websiteRoot The site folder to scan.
 * @param packagesRoot The workspace packages folder.
 * @param published Published package entry specifiers from published manifests.
 * @param tooling Private workspace tooling specifiers allowed only to tooling files.
 * @returns One sentence for each offending file and specifier.
 */
export function websiteImportViolations(
  websiteRoot: string,
  packagesRoot: string,
  published: ReadonlySet<string>,
  tooling: ReadonlySet<string> = new Set(),
): string[] {
  const packages: string = path.resolve(packagesRoot);
  const violations: string[] = [];
  for (const file of walk(path.resolve(websiteRoot))) {
    const text: string = fs.readFileSync(file, "utf8");
    const consumer: string = path.relative(path.dirname(websiteRoot), file).replaceAll("\\", "/");
    const siteRelative: string = consumer.replace(/^website\//u, "");
    for (const match of text.matchAll(IMPORT)) {
      const specifier: string = match[1]!;
      const resolved: string | null = specifier.startsWith(".")
        ? path.resolve(path.dirname(file), specifier)
        : null;
      const reachesPackage: boolean =
        resolved !== null &&
        (resolved === packages || resolved.startsWith(packages + path.sep));
      if (reachesPackage) {
        violations.push(consumer + ": " + specifier + " reaches package sources");
        continue;
      }
      if (!specifier.startsWith("@automovie/") && specifier !== "automovie" &&
          !specifier.startsWith("automovie/")) continue;
      if (published.has(specifier)) continue;
      if (tooling.has(specifier)) {
        if (!isToolingFile(siteRelative))
          violations.push(consumer + ": " + specifier + " uses private tooling in site source");
        continue;
      }
      violations.push(consumer + ": " + specifier + " is not a published package entry");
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
