import { locateSources } from "@automovie/config/locate-sources";
import type { Plugin, PluginBuild } from "esbuild";
import { pathToFileURL } from "node:url";

const installed: Plugin = {
  name: "installed-packages",
  setup(setup: PluginBuild): void {
    const resolving = Symbol("resolving");
    setup.onResolve({ filter: /^[^./]/ }, async (args) => {
      if (args.pluginData === resolving) return undefined;
      const resolved = await setup.resolve(args.path, {
        kind: args.kind,
        importer: args.importer,
        resolveDir: args.resolveDir,
        pluginData: resolving,
      });
      if (resolved.errors.length !== 0) return { errors: resolved.errors };
      if (resolved.external) return { path: args.path, external: true };
      return resolved.path.split(/[\\/]/).includes("node_modules")
        ? { path: pathToFileURL(resolved.path).href, external: true }
        : { path: resolved.path };
    });
  },
};

/** Bundle workspace sources while retaining installed and source-relative assets. */
export const workspaceSourcePlugins: Plugin[] = [
  installed,
  locateSources(/[\\/]packages[\\/].*\.[cm]?tsx?$/),
];
