import { createRequire } from "node:module";
import * as path from "node:path";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";

/**
 * Load the Vite of a package for a page that serves small modules.
 *
 * Its servers bundle no dependency in advance. Everything else is Vite's own.
 *
 * @param name Folder of the package below `packages`.
 */
export function loadPlainVite(name: string): loadPlainVite.IVite {
  const vite: loadPlainVite.IVite = createRequire(
    path.join(repositoryRoot(), "packages", name, "package.json"),
  )("vite");
  return {
    createServer: (config: object): Promise<unknown> =>
      vite.createServer({
        ...config,
        optimizeDeps: { noDiscovery: true, include: [] },
      }),
    loadConfigFromFile: vite.loadConfigFromFile,
  };
}

/** The result of {@link loadPlainVite}. */
export declare namespace loadPlainVite {
  /** What the page server calls of a production's Vite. */
  export interface IVite {
    /** Start a server. */
    createServer(config: object): Promise<unknown>;

    /** Find and load the configuration file below a folder. */
    loadConfigFromFile(
      environment: object,
      file: string | undefined,
      root: string,
    ): Promise<unknown>;
  }
}
