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
  const chunks = new Map<string, Set<string>>();
  const names = new Map<string, string | undefined>();
  for (const [route, files] of Object.entries(routes)) {
    const extra = routeAllowed[route];
    const found: Map<string, string> = new Map();
    for (const file of files) {
      if (!file.endsWith(".js")) continue;
      let loaded = chunks.get(file);
      if (loaded === undefined) {
        const sources = modules[file];
        if (sources === undefined)
          throw new Error(`The build recorded no sources for ${file} of ${route}`);
        loaded = new Set();
        for (const source of sources) {
          if (!names.has(source)) names.set(source, specifierOf(source, bundles));
          const name = names.get(source);
          if (name !== undefined) loaded.add(name);
        }
        chunks.set(file, loaded);
      }
      for (const name of loaded)
        if (!allowed.has(name) && !extra?.includes(name)) found.set(name, file);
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
