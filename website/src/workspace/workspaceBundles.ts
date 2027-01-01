import { workspaceModules } from "@automovie/config";

/** A workspace package and the sources that identify it in a route's chunks. */
export interface IWorkspaceBundle {
  /** The name the site imports, such as `@automovie/recovery`. */
  specifier: string;

  /** The package that publishes it. */
  name: string;

  /** That package's folder, absolute. */
  folder: string;

  /** The source the name loads, absolute. */
  source: string;

  /** The filename in older chunk reports that used prebundled packages. */
  file: string;
}

/**
 * List the bundle of every workspace module that the site can import, from the
 * manifests of the packages it needs.
 *
 * @param site The site's folder.
 */
export function workspaceBundles(site: string): IWorkspaceBundle[] {
  return workspaceModules(site).map(
    ({ specifier, name, folder, source }): IWorkspaceBundle => ({
      specifier,
      name,
      folder,
      source,
      file: `${name.slice(name.indexOf("/") + 1)}.mjs`,
    }),
  );
}
