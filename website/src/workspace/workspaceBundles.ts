import { workspaceModules } from "@automovie/config/workspace-modules";

/** One published module of the workspace, bundled into a file of its own. */
export interface IWorkspaceBundle {
  /** The name the site imports, such as `@automovie/gallery/compute`. */
  specifier: string;

  /** The package that publishes it. */
  name: string;

  /** That package's folder, absolute. */
  folder: string;

  /** The source the name loads, absolute. */
  source: string;

  /** The name of the bundled file. */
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
      file: `${specifier.slice(specifier.indexOf("/") + 1).replaceAll("/", "-")}.mjs`,
    }),
  );
}
