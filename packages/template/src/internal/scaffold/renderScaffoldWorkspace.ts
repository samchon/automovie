import * as fs from "node:fs";
import * as path from "node:path";
import { stringify } from "yaml";

import type { IAutoMovieTemplateWorkspaceRequest } from "../../scaffold/IAutoMovieTemplateWorkspaceRequest";
import { completeScaffoldWorkspace } from "./completeScaffoldWorkspace";
import { SCAFFOLD_PACKAGE_ROOT } from "./SCAFFOLD_PACKAGE_ROOT";

/** Read packaged catalog settings and apply them to the requested workspace. */
export function renderScaffoldWorkspace(
  input: IAutoMovieTemplateWorkspaceRequest.Input,
  packageRoot: string = SCAFFOLD_PACKAGE_ROOT,
): string {
  const workspace: IAutoMovieTemplateWorkspaceRequest.Mode = readRequest(input);
  const settings: IScaffoldSettings = JSON.parse(
    fs.readFileSync(
      path.join(packageRoot, "generated", "pnpm-workspace.json"),
      "utf8",
    ),
  );
  const manifest: IRenderWorkspaceManifest = JSON.parse(
    fs.readFileSync(path.join(packageRoot, "package.json"), "utf8"),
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

  return completeScaffoldWorkspace(
    workspace.source,
    workspace.directory,
    catalogs,
    (directories, name) => linkedSibling(workspace.directory, directories, name),
  );
}

/**
 * Name the requested mode.
 *
 * A bare kind string creates new settings; an untagged request completes
 * catalogs.
 */
function readRequest(
  input: IAutoMovieTemplateWorkspaceRequest.Input,
): IAutoMovieTemplateWorkspaceRequest.Mode {
  if (input === "production" || input === "workspace")
    return { type: "create", kind: input };
  if (input.type === "create") return input;
  return { type: "complete", directory: input.directory, source: input.source };
}

/** Catalog dependencies and build policy collected from shipped manifests. */
interface IScaffoldSettings {
  automovie: string[];
  catalogs: Record<string, Record<string, string>>;
  allowBuilds: Record<string, boolean>;
}

/** Resolve a missing scoped SDK package beside the linked SDK packages. */
function linkedSibling(
  root: string,
  directories: ReadonlySet<string>,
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

/** The package manifest field read for catalog ranges. */
interface IRenderWorkspaceManifest {
  version: string;
}
