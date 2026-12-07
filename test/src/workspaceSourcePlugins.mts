import type { Plugin, PluginBuild } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const testRoot = path.resolve(import.meta.dirname, "..");

const installed: Plugin = {
  name: "installed-packages",
  setup(setup: PluginBuild): void {
    const resolving = Symbol("resolving");
    setup.onResolve({ filter: /^[^./]/ }, async (args) => {
      if (args.pluginData === resolving) return undefined;
      let resolved = await setup.resolve(args.path, {
        kind: args.kind,
        importer: args.importer,
        resolveDir: args.resolveDir,
        pluginData: resolving,
      });
      if (resolved.errors.length !== 0 && args.resolveDir !== testRoot) {
        const fallback = await setup.resolve(args.path, {
          kind: args.kind,
          importer: args.importer,
          resolveDir: testRoot,
          pluginData: resolving,
        });
        if (fallback.errors.length === 0) resolved = fallback;
      }
      if (resolved.errors.length !== 0) return { errors: resolved.errors };
      if (resolved.external) return { path: args.path, external: true };
      return resolved.path.split(/[\\/]/).includes("node_modules")
        ? { path: pathToFileURL(resolved.path).href, external: true }
        : { path: resolved.path };
    });
  },
};

const packageLocation: Plugin = {
  name: "package-location",
  setup(setup: PluginBuild): void {
    setup.onLoad({ filter: /[\\/]packages[\\/].*\.tsx?$/ }, async (args) => {
      if (args.path.split(/[\\/]/).includes("node_modules")) return undefined;
      const source = await fs.promises.readFile(args.path, "utf8");
      if (!/\b__(?:dirname|filename)\b/.test(source)) return undefined;
      return {
        contents: [
          `const __sourceFilename = ${JSON.stringify(args.path)};`,
          `const __sourceDirname = ${JSON.stringify(path.dirname(args.path))};`,
          source
            .replace(/\b__dirname\b/g, "__sourceDirname")
            .replace(/\b__filename\b/g, "__sourceFilename"),
        ].join("\n"),
        loader: args.path.endsWith(".tsx") ? "tsx" : "ts",
        resolveDir: path.dirname(args.path),
      };
    });
  },
};

/** Bundle workspace sources while retaining installed and source-relative assets. */
export const workspaceSourcePlugins: Plugin[] = [installed, packageLocation];
