import path from "node:path";

import type { IChunkModules } from "./recordChunkModules";
import type { IWorkspaceBundle } from "./workspaceBundles";

/** What a check of the first loads reads from a build. */
export interface IFirstLoads {
  /** The built files each route loads before any request of the reader. */
  routes: Readonly<Record<string, readonly string[]>>;

  /** The sources of each built file. */
  modules: Readonly<IChunkModules>;

  /** The published modules of the workspace and their bundled files. */
  bundles: readonly IWorkspaceBundle[];

  /** The names every route may load at once. */
  allowed: ReadonlySet<string>;

  /** The further names one route may load at once. */
  routeAllowed: Readonly<Record<string, readonly string[]>>;
}

/**
 * List each published module of the workspace that a route loads before the
 * reader asks for anything and that it may not.
 *
 * @returns One sentence for each route and module.
 * @throws When a route loads a file whose sources the build did not record.
 */
export function firstLoadViolations(input: IFirstLoads): string[] {
  const { routes, modules, bundles, allowed, routeAllowed }: IFirstLoads = input;
  const violations: string[] = [];
  for (const [route, files] of Object.entries(routes)) {
    const permitted: ReadonlySet<string> = new Set([
      ...allowed,
      ...(routeAllowed[route] ?? []),
    ]);
    const found: Map<string, string> = new Map();
    for (const file of files) {
      if (!file.endsWith(".js")) continue;
      const sources: readonly string[] | undefined = modules[file];
      if (sources === undefined)
        throw new Error(`The build recorded no sources for ${file} of ${route}`);
      for (const source of sources) {
        const loaded: string | undefined = specifierOf(source, bundles);
        if (loaded !== undefined && !permitted.has(loaded)) found.set(loaded, file);
      }
    }
    for (const [name, file] of found)
      violations.push(`${route}: ${file} carries ${name}`);
  }
  return violations;
}

/**
 * The published name behind a source: the one bundled into this file, or the
 * package whose folder holds it. Undefined for a source of the site.
 */
function specifierOf(
  source: string,
  bundles: readonly IWorkspaceBundle[],
): string | undefined {
  const bundled: IWorkspaceBundle | undefined = bundles.find(
    ({ file }: IWorkspaceBundle): boolean =>
      source.endsWith(`/.next-workspace/${file}`),
  );
  if (bundled !== undefined) return bundled.specifier;
  return bundles.find(({ folder }: IWorkspaceBundle): boolean =>
    source.startsWith(`${folder.split(path.sep).join("/")}/`),
  )?.name;
}
