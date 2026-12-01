import * as fs from "node:fs";
import * as path from "node:path";
import { type Document, isMap, parseDocument, stringify, visit } from "yaml";

import type { IAutoMovieTemplateWorkspaceRequest } from "../IAutoMovieTemplateWorkspaceRequest";

/*
 * Render pnpm settings for a new production or workspace. Given an existing
 * workspace's directory and YAML, fill missing scaffold catalog entries.
 * Existing pins, overrides, workspace members and build policy keep their
 * values. A linked SDK supplies missing scoped packages when their sibling
 * manifests identify them. Other new entries use the installed scaffold's
 * ranges.
 * Parameter input: The new layout or the existing workspace whose catalogs the
 * CLI needs, read by `readRequest`.
 * Returns: Workspace YAML, byte-for-byte unchanged when every required entry
 * exists.
 * If the shipped settings or workspace YAML cannot be read as required.
 */
export function renderWorkspace(
  input: IAutoMovieTemplateWorkspaceRequest.Input,
): string {
  const workspace: IAutoMovieTemplateWorkspaceRequest.Mode = readRequest(input);
  const settings: IScaffoldSettings = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "../../../generated/pnpm-workspace.json"),
      "utf8",
    ),
  );
  const manifest: IRenderWorkspaceManifest = JSON.parse(
    fs.readFileSync(path.join(__dirname, "../../../package.json"), "utf8"),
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
