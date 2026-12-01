// Prepare what `AutoMovieTemplateScaffold.create` reads from `generated`, which git
// ignores and the package publishes:
//
// - `generated/skills`: the repository skill items the scaffold's `$<name>`
//   placeholders name, ready for expansion by the scaffold reader;
// - `generated/sections`: root skill Markdown sources referenced by section
//   markers, validated before the scaffold reader expands them;
// - `generated/pnpm-workspace.json`: the default-catalog ranges of the
//   scaffold's third-party dependencies, read from the repository's own
//   pnpm-workspace.yaml, with its build policy for those dependencies. The
//   `automovie` catalog lists names only; its range is the template's own
//   version, read at creation.
import {
  cpSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, relative as relativePath, resolve, sep } from "node:path";
import { parse } from "yaml";

import { listFiles } from "../src/scaffold/internal/listFiles";
import { sharedSkillPath } from "../src/scaffold/internal/sharedSkillPath";
import { transcludeMarkdownSection } from "../src/scaffold/internal/transcludeMarkdownSection";

const ROOT: string = resolve(__dirname, "../../..");
const SCAFFOLD: string = resolve(__dirname, "../scaffold");
const GENERATED: string = resolve(__dirname, "../generated");

// Rebuilt whole, so an item a placeholder no longer names cannot ship.
rmSync(GENERATED, { force: true, recursive: true });
for (const relative of listFiles(resolve(SCAFFOLD, "instructions"))) {
  if (!relative.endsWith(".md")) continue;
  const scaffoldFile: string = resolve(SCAFFOLD, "instructions", relative);
  const markdown: string = readFileSync(scaffoldFile, "utf8");
  const sectionSource: string | null = transcludeMarkdownSection.sourcePath(
    markdown,
    relative,
  );
  if (sectionSource === null) continue;

  const sourceRoot: string = resolve(ROOT, ".agents/skills");
  const source: string = resolve(ROOT, sectionSource);
  const sourceWithinRoot: string = relativePath(sourceRoot, source);
  if (
    sourceWithinRoot === ".." ||
    sourceWithinRoot.startsWith(`..${sep}`) ||
    sourceWithinRoot === "" ||
    sourceWithinRoot === "."
  )
    throw new Error(
      `section source "${sectionSource}" is not below the root skills directory`,
    );
  if (!lstatSync(source, { throwIfNoEntry: false })?.isFile())
    throw new Error(`section source "${sectionSource}" does not exist`);
  const sourceMarkdown: string = readFileSync(source, "utf8");
  transcludeMarkdownSection.expand(markdown, relative, sourceMarkdown);
  const destination: string = resolve(GENERATED, "sections", sectionSource);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, sourceMarkdown);
}

for (const relative of listFiles(resolve(SCAFFOLD, "instructions"))) {
  const shared: string | null = sharedSkillPath(relative);
  if (shared === null) continue;
  const destination: string = resolve(GENERATED, "skills", shared);
  mkdirSync(dirname(destination), { recursive: true });
  cpSync(resolve(ROOT, ".agents/skills", shared), destination, {
    recursive: true,
  });
}

const workspace: {
  catalogs: Record<string, Record<string, string>>;
  allowBuilds: Record<string, boolean>;
} = parse(readFileSync(resolve(ROOT, "pnpm-workspace.yaml"), "utf8"));
// SDK packages use the `automovie` catalog. Every other package uses the
// default catalog (`catalog:`), so a production never sees this repository's
// own catalog names; its range is the one repository catalog entry naming it.
const automovie: Set<string> = new Set();
const defaults: Record<string, string> = {};
for (const layer of ["production", "workspace"]) {
  const manifest: Record<string, Record<string, string> | undefined> =
    JSON.parse(readFileSync(resolve(SCAFFOLD, layer, "package.json"), "utf8"));
  for (const [key, specifier] of Object.entries({
    ...manifest.dependencies,
    ...manifest.devDependencies,
  })) {
    if (specifier === "catalog:automovie") {
      automovie.add(key);
      continue;
    }
    if (specifier !== "catalog:")
      throw new Error(
        `scaffold/${layer}/package.json: ${key} must use catalog:automovie or the default catalog:`,
      );
    const ranges: Set<string> = new Set(
      Object.values(workspace.catalogs).flatMap(
        (catalog: Record<string, string>): string[] =>
          catalog[key] === undefined ? [] : [catalog[key]],
      ),
    );
    if (ranges.size !== 1)
      throw new Error(
        `scaffold/${layer}/package.json: ${key} needs exactly one range in the pnpm-workspace.yaml catalogs, found ${ranges.size}`,
      );
    defaults[key] = [...ranges][0]!;
  }
}
// Build policy only for packages the scaffold itself depends on; the
// repository's policy for its own tools never reaches a production.
const dependencies: Set<string> = new Set([
  ...automovie,
  ...Object.keys(defaults),
]);
mkdirSync(GENERATED, { recursive: true });
writeFileSync(
  resolve(GENERATED, "pnpm-workspace.json"),
  JSON.stringify(
    {
      automovie: [...automovie].sort(),
      catalogs: { default: defaults },
      allowBuilds: Object.fromEntries(
        Object.entries(workspace.allowBuilds).filter(
          ([name]: [string, boolean]): boolean => dependencies.has(name),
        ),
      ),
    },
    null,
    2,
  ),
);
