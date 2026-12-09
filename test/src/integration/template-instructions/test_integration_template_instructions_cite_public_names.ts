import { AutoMovieTemplateScaffold } from "@automovie/template";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";

/** An SDK name as the instructions cite it, with its member path. */
const CITATION: RegExp = /\bI?AutoMovie[A-Z]\w*(?:\.\w+)*/g;

/** An exported top-level declaration of an SDK name. */
const DECLARATION: RegExp =
  /\bexport\s+(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(?:const|let|var|function\*?|class|interface|type|namespace|enum)\s+(I?AutoMovie[A-Z]\w*)\b/g;

/**
 * Every SDK name the scaffold's installed instructions cite resolves to a
 * public declaration of a package under `packages/`.
 *
 * The template depends on no SDK package, so only a check that reads the
 * installed text beside every package's source can see a citation an SDK
 * rename left stale (#5032 shipped one).
 *
 * Scenarios:
 *
 * 1. The instruction files `AutoMovieTemplateScaffold.create` installs for a
 *    production, a workspace root and a workspace member cite owners and
 *    `Owner.member` paths.
 * 2. Each cited owner is exported by a source file outside every `internal/`
 *    folder of some package, and each cited first member is declared in a file
 *    that exports its owner.
 * 3. The same check reports a cited owner and a cited first member once
 *    renamed, so it cannot pass by reading nothing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the installed files read, the owner and first-member rules, and the renamed citations that must fail.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the instruction files through the public `AutoMovieTemplateScaffold.create` and reads every package's source files as a production's author meets them.
 * @evidence contracts/development/testing.md#independent-expectations Expects every citation to resolve, each failure named with its file, and a renamed owner and member to be reported.
 */
export async function test_integration_template_instructions_cite_public_names(): Promise<void> {
  const cited: Map<string, string> = citedNames();
  const index: Map<string, string[]> = publicDeclarations(
    path.join(repositoryRoot(), "packages"),
  );

  const failures: string[] = [];
  for (const [name, file] of cited) {
    const reason: string | null = unresolved(name, index);
    if (reason !== null) failures.push(`${name} (${file}): ${reason}`);
  }
  assert.deepEqual(failures, []);

  const sample: string | undefined = [...cited.keys()].find(
    (name: string): boolean => name.includes("."),
  );
  assert.ok(sample !== undefined, "the instructions cite no Owner.member path");
  const [owner, member] = sample.split(".") as [string, string];
  assert.notEqual(unresolved(`${owner}Renamed.${member}`, index), null);
  assert.notEqual(unresolved(`${owner}.${member}Renamed`, index), null);
}

/**
 * Collect the SDK names the installed instructions cite.
 *
 * A workspace member reads its skills from the workspace root, so the root's
 * instructions are read beside the member's own.
 *
 * @returns Each cited `I?AutoMovie<Name>(.member)*` text, keyed to the first
 *   instruction file citing it as `<kind>:<path>`.
 */
function citedNames(): Map<string, string> {
  const cited: Map<string, string> = new Map();
  for (const kind of ["production", "workspace", "workspace-production"] as const) {
    const files: Record<string, string> = AutoMovieTemplateScaffold.create({
      kind,
      name: "instructions",
    });
    for (const [file, text] of Object.entries(files)) {
      if (!AutoMovieTemplateScaffold.isInstruction(file)) continue;
      for (const match of text.matchAll(CITATION))
        if (!cited.has(match[0])) cited.set(match[0], `${kind}:${file}`);
    }
  }
  assert.ok(cited.size !== 0, "the instructions cite no SDK name");
  return cited;
}

/**
 * Index the declarations each package exports from its public source.
 *
 * @param packages The repository's `packages/` folder.
 * @returns Each exported `I?AutoMovie<Name>` declaration, keyed to the source
 *   files outside `internal/` folders that declare it.
 */
function publicDeclarations(packages: string): Map<string, string[]> {
  const index: Map<string, string[]> = new Map();
  const visit = (directory: string): void => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const location: string = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "internal") visit(location);
        continue;
      }
      if (!/\.tsx?$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name))
        continue;
      const text: string = fs.readFileSync(location, "utf8");
      for (const match of text.matchAll(DECLARATION)) {
        const files: string[] = index.get(match[1]!) ?? [];
        if (!files.includes(location)) files.push(location);
        index.set(match[1]!, files);
      }
    }
  };
  for (const name of fs.readdirSync(packages)) {
    const source: string = path.join(packages, name, "src");
    if (fs.existsSync(source)) visit(source);
  }
  return index;
}

/**
 * Tell why a cited name does not resolve.
 *
 * @param name The cited `Owner` or `Owner.member(.more)*` text.
 * @param index The exported declarations by name.
 * @returns `null` when the owner is exported and its first member, if cited,
 *   is declared in a file exporting the owner; otherwise the reason.
 */
function unresolved(
  name: string,
  index: ReadonlyMap<string, readonly string[]>,
): string | null {
  const [owner, member] = name.split(".") as [string, string | undefined];
  const files: readonly string[] = index.get(owner) ?? [];
  if (files.length === 0) return `no package exports ${owner} outside internal/`;
  if (member === undefined) return null;
  const declared: RegExp = new RegExp(
    String.raw`(?:^|[\s{(,;])(?:(?:export|declare|async|abstract|static|readonly|public|get|set|function\*?|const|let|var|type|interface|class|enum|namespace)\s+)*["']?${member}["']?\s*[?!]?\s*(?:[:(<={]|extends\b)`,
    "m",
  );
  return files.some((file: string): boolean =>
    declared.test(fs.readFileSync(file, "utf8")),
  )
    ? null
    : `${member} is not declared in ${files.map((file: string): string => path.basename(file)).join(", ")}`;
}

