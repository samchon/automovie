import type {
  OnLoadResult,
  OnResolveArgs,
  OnResolveResult,
  Plugin,
  PluginBuild,
} from "esbuild";
import fs from "node:fs";
import path from "node:path";

/**
 * An esbuild plugin that builds a selected test file deleted after selection
 * as an empty module instead of failing the whole build, and records its name.
 *
 * The runner selects test files by a glob, then builds them; in a shared
 * checkout another change may delete one of them in between. An entry point
 * that no longer exists when esbuild resolves it resolves to an empty module of
 * its own namespace, and its basename joins `vanished`, so the caller drops it
 * from the names it runs. An entry that exists, and every non-entry import,
 * resolve as usual: a missing import is still the build error it was.
 *
 * Register it before any plugin that resolves bare-looking specifiers, since an
 * entry such as `src\features\a\test_a.ts` does not start with a dot.
 *
 * @param root The directory entry paths are relative to (`absWorkingDir`).
 * @param vanished Receives the basename of each deleted entry.
 * @returns The plugin.
 */
export function skipVanishedEntries(
  root: string,
  vanished: Set<string>,
): Plugin {
  return {
    name: "skip-vanished-entries",
    setup(build: PluginBuild): void {
      build.onResolve(
        { filter: /\.tsx?$/ },
        (args: OnResolveArgs): OnResolveResult | undefined => {
          if (args.kind !== "entry-point") return undefined;
          const file: string = path.resolve(root, args.path);
          if (fs.existsSync(file)) return undefined;
          vanished.add(path.basename(file).replace(/(?:\.test)?\.tsx?$/u, ""));
          return { path: file, namespace: NAMESPACE };
        },
      );
      build.onLoad(
        { filter: /.*/, namespace: NAMESPACE },
        (): OnLoadResult => ({ contents: "", loader: "js" }),
      );
    },
  };
}

/* The namespace of a deleted entry's empty module. */
const NAMESPACE: string = "vanished-entry";
