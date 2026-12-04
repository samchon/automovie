import * as fs from "node:fs";
import * as path from "node:path";
import { isMap, parseDocument, stringify, visit, type Document } from "yaml";

import type { IAutoMovieTemplateScaffoldProps } from "./IAutoMovieTemplateScaffoldProps";
import type { IAutoMovieTemplateWorkspaceRequest } from "./IAutoMovieTemplateWorkspaceRequest";
import { listFiles } from "./internal/listFiles";
import { removeMarkdownReferences } from "./internal/removeMarkdownReferences";
import { sharedSkillPath } from "./internal/sharedSkillPath";

/*
 * Both `src/scaffold` and `lib/scaffold` are two levels below the package root.
 */
const PACKAGE: string = path.resolve(__dirname, "../..");

/** Prepare the files and workspace settings used by the AutoMovie creator. */
export namespace AutoMovieTemplateScaffold {
  /**
   * Assemble the files for one AutoMovie installation.
   *
   * Standalone productions receive local skills, catalogs and Evidence setup.
   * Workspace roots receive shared skills and member catalogs. Workspace
   * productions receive their project files and read skills from the root.
   *
   * @param props The installation kind and name.
   * @returns UTF-8 text keyed by path relative to the installation. Paths use
   *   forward slashes. The caller writes the files to disk.
   * @throws If the project name is refused, packaged inputs cannot be read, or
   *   two scaffold sources claim the same output path.
   */
  export function create(
    props: IAutoMovieTemplateScaffoldProps,
  ): Record<string, string> {
    const name: string = AutoMovieTemplateScaffold.assertProjectName(
      props.name,
    );
    const skills: string =
      props.kind === "workspace-production"
        ? "../../../.agents/skills"
        : ".agents/skills";
    const files: Record<string, string> = Object.create(null) as Record<
      string,
      string
    >;
    function add(relative: string, content: string): void {
      if (relative in files)
        throw new Error(`scaffold sources collide at "${relative}"`);
      files[relative] = content
        .replaceAll("\r\n", "\n")
        .replaceAll(/\{\{(?:name|skills)\}\}/gu, (token: string): string =>
          token === "{{name}}" ? name : skills,
        );
    }

    if (props.kind !== "workspace-production") readLayer("instructions", add);
    readLayer(props.kind === "workspace" ? "workspace" : "production", add);
    if (props.kind !== "workspace-production")
      add(
        "pnpm-workspace.yaml",
        AutoMovieTemplateScaffold.renderWorkspace({ type: "create", kind: props.kind }),
      );
    if (props.kind !== "workspace")
      add(
        "evidence.config.ts",
        renderEvidenceConfig(props.kind === "workspace-production"),
      );
    return files;
  }

  /**
   * Tell whether AutoMovie owns a path `create` returns.
   *
   * AutoMovie owns only its shipped agent instructions: `AGENTS.md` and
   * everything under `.agents/`. An installer replaces them with the
   * installed version. Every other file, such as `package.json`,
   * `vite.config.ts`, `tsconfig.json`, `PROJECT.md` and source, belongs to
   * the project once written. An installer writes it only when it is missing
   * and never overwrites the project's copy.
   *
   * @param relative A key of the map `create` returns: relative to the
   *   installation, with forward slashes.
   * @returns True for AutoMovie's shipped instructions.
   */
  export function isInstruction(relative: string): boolean {
    return relative === "AGENTS.md" || relative.startsWith(".agents/");
  }

  /**
   * Render pnpm settings for a new installation or complete an existing file.
   *
   * A new workspace adds member globs. Both new layouts include the
   * `automovie` catalog for SDK packages, pnpm's default catalog for
   * third-party packages and the build policy of the scaffold's own
   * dependencies. For an existing file, add only missing catalog entries;
   * default-catalog entries go to a top-level `catalog` when the file keeps
   * its default catalog there, and to `catalogs.default` otherwise.
   * Compatible linked SDK siblings supply missing scoped entries when no
   * override owns them. Return the original text when every entry exists.
   *
   * @param workspace A `create` request for a new layout or a `complete`
   *   request with the existing YAML and its directory. The older bare
   *   `production` or `workspace` string and an untagged completion request
   *   keep their meaning.
   * @returns Workspace YAML. The caller writes any changes.
   * @throws If required package data or a linked manifest cannot be read, or
   *   the existing YAML or a required mapping is invalid.
   */
  export function renderWorkspace(
    input: IAutoMovieTemplateWorkspaceRequest.Input,
  ): string {
    const workspace: IAutoMovieTemplateWorkspaceRequest.Mode = readRequest(
      input,
    );
    const settings: IScaffoldSettings = JSON.parse(
      fs.readFileSync(
        path.join(PACKAGE, "generated", "pnpm-workspace.json"),
        "utf8",
      ),
    );
    const manifest: IRenderWorkspaceManifest = JSON.parse(
      fs.readFileSync(path.join(PACKAGE, "package.json"), "utf8"),
    );
    const catalogs: Record<string, Record<string, string>> = {
      automovie: Object.fromEntries(
        settings.automovie.map((name: string) => [name, `^${manifest.version}`]),
      ),
      ...settings.catalogs,
    };
    if (workspace.type === "create")
      return stringify({
        ...(workspace.kind === "workspace"
          ? { packages: ["movies/shorts/*", "movies/series/*", "packages/*"] }
          : {}),
        catalogs,
        allowBuilds: settings.allowBuilds,
      });

    const document: Document = parseDocument(workspace.source, { merge: true });
    if (document.errors.length) throw document.errors[0];
    const root: Map<string, unknown> = mapping(
      document.toJS({ mapAsMap: true }),
      "pnpm-workspace.yaml",
    );
    const current: Map<string, unknown> = mapping(
      root.get("catalogs"),
      "catalogs",
    );
    const sdk: Map<string, unknown> = mapping(
      current.get("automovie"),
      "catalogs.automovie",
    );
    const overrides: Map<string, unknown> = mapping(
      root.get("overrides"),
      "overrides",
    );
    const directories: Set<string> = new Set();
    for (const [name, spec] of new Map([...sdk, ...overrides]))
      if (
        name.startsWith("@automovie/") &&
        typeof spec === "string" &&
        spec.startsWith("link:")
      )
        directories.add(
          path.dirname(path.resolve(workspace.directory, spec.slice(5))),
        );

    // pnpm reads the default catalog from a top-level `catalog` or from
    // `catalogs.default` and refuses both, so complete the one the file uses.
    const topLevelDefault: boolean = root.has("catalog");
    let changed: boolean = false;
    let catalogsIsolated: boolean = false;
    for (const [catalog, dependencies] of Object.entries(catalogs)) {
      const keys: string[] =
        catalog === "default" && topLevelDefault
          ? ["catalog"]
          : ["catalogs", catalog];
      const entries: Map<string, unknown> = mapping(
        keys.length === 1 ? root.get("catalog") : current.get(catalog),
        keys.join("."),
      );
      const missing: [string, string][] = Object.entries(dependencies).filter(
        ([name]) => !entries.has(name),
      );
      if (missing.length === 0) continue;
      if (keys.length === 2 && !catalogsIsolated) {
        isolateMapping(document, ["catalogs"], current);
        catalogsIsolated = true;
      }
      isolateMapping(document, keys, entries);
      for (const [name, range] of missing) {
        const link: string | undefined =
          catalog === "automovie" && !overrides.has(name)
            ? linkedSibling(workspace.directory, directories, name)
            : undefined;
        document.setIn([...keys, name], link ?? range);
      }
      changed = true;
    }
    return changed ? document.toString() : workspace.source;
  }

  /**
   * Trim a name and check the scaffold's directory-segment rules.
   *
   * @param name The supplied project or workspace name.
   * @returns The trimmed name.
   * @throws If the trimmed name is empty, is `.` or `..`, ends in a dot,
   *   contains a reserved path character or ASCII control character below
   *   U+0020, or starts with a reserved device name followed by a dot or the
   *   end of the name.
   */
  export function assertProjectName(name: string): string {
    const trimmed: string = name.trim();
    if (trimmed.length === 0) throw new Error("scaffold requires a project name");
    if (
      trimmed === "." ||
      trimmed === ".." ||
      trimmed.endsWith(".") ||
      /[<>:"/\\|?*\u0000-\u001f]/u.test(trimmed) ||
      /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu.test(trimmed)
    )
      throw new Error(
        `scaffold project name "${trimmed}" must be one portable directory segment`,
      );
    return trimmed;
  }
}

/*
 * Pass every file of one scaffold layer to `add`, expanding shared-skill
 * placeholders and renaming the root `_gitignore`.
 */
function readLayer(
  layer: "instructions" | "production" | "workspace",
  add: (relative: string, content: string) => void,
): void {
  const root: string = path.join(PACKAGE, "scaffold", layer);

  /*
   * Strip the source note while keeping one of its surrounding blank lines.
   */
  function read(file: string): string {
    const text: string = fs.readFileSync(file, "utf8");
    return layer === "instructions" && file.endsWith(".md")
      ? removeMarkdownReferences(text)
      : text;
  }

  for (const relative of listFiles(root)) {
    const shared: string | null = sharedSkillPath(relative);
    if (shared === null) {
      add(
        relative === "_gitignore" ? ".gitignore" : toPosix(relative),
        read(path.join(root, relative)),
      );
      continue;
    }
    const item: string = path.join(PACKAGE, "generated", "skills", shared);
    const target: string = `.agents/skills/${shared}`;
    if (fs.statSync(item).isDirectory())
      for (const file of listFiles(item))
        add(`${target}/${toPosix(file)}`, read(path.join(item, file)));
    else add(target, read(item));
  }
}

/*
 * The `evidence.config.ts` of a production, reading its own skills or, inside a
 * workspace, the root's.
 */
function renderEvidenceConfig(workspace: boolean): string {
  return [
    `import { AutoMovieEvidenceConfig } from "@automovie/evidence";`,
    ``,
    workspace
      ? `/** The default project checks source and tests without selecting a narrative, against the workspace root's skills. */`
      : `/** The default project checks source and tests without selecting a narrative. */`,
    `export default AutoMovieEvidenceConfig.create({`,
    `  location: import.meta.dirname,`,
    ...(workspace ? [`  skills: "../../../.agents/skills",`] : []),
    `});`,
    ``,
  ].join("\n");
}

/*
 * Spell a platform-relative path with the forward slashes scaffold keys use.
 */
function toPosix(relative: string): string {
  return relative.split(path.sep).join("/");
}

/*
 * Name the requested mode. The older bare kind string creates new settings,
 * and an untagged request completes catalogs.
 */
function readRequest(
  input: IAutoMovieTemplateWorkspaceRequest.Input,
): IAutoMovieTemplateWorkspaceRequest.Mode {
  if (input === "production" || input === "workspace")
    return { type: "create", kind: input };
  if (input.type === "create") return input;
  return { type: "complete", directory: input.directory, source: input.source };
}

/*
 * Catalog dependencies and build policy collected from shipped manifests.
 */
interface IScaffoldSettings {
  automovie: string[];
  catalogs: Record<string, Record<string, string>>;
  allowBuilds: Record<string, boolean>;
}

/*
 * Give this path its own entries, preserving the old values at other uses of
 * its anchor.
 */
function isolateMapping(
  document: Document,
  keys: string[],
  values: Map<string, unknown>,
): void {
  const node = document.getIn(keys, true);
  if (!isMap(node)) {
    document.setIn(keys, document.createNode(values));
    return;
  }
  if (node.anchor)
    visit(document, {
      Alias: (_key, alias) => {
        if (alias.resolve(document) === node)
          return document.createNode(values, { aliasDuplicateObjects: false });
      },
    });
}

/*
 * Read an optional YAML mapping, refusing malformed pnpm settings before edits.
 */
function mapping(value: unknown, key: string): Map<string, unknown> {
  if (value === undefined || value === null) return new Map();
  if (value instanceof Map) return value;
  throw new Error(`${key} must be a mapping in pnpm-workspace.yaml`);
}

/*
 * Resolve a missing scoped SDK package beside the workspace's linked SDK
 * packages.
 */
function linkedSibling(
  root: string,
  directories: Set<string>,
  name: string,
): string | undefined {
  if (!name.startsWith("@automovie/")) return undefined;
  for (const directory of directories) {
    const candidate: string = path.join(
      directory,
      name.slice("@automovie/".length),
    );
    const file: string = path.join(candidate, "package.json");
    if (
      fs.existsSync(file) &&
      JSON.parse(fs.readFileSync(file, "utf8")).name === name
    )
      return `link:${path.relative(root, candidate).split(path.sep).join("/")}`;
  }
  return undefined;
}

interface IRenderWorkspaceManifest {
  version: string;
}
