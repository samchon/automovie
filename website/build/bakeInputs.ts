import { registerHooks, type ModuleHooks } from "node:module";
import { serialize } from "node:v8";
import { deflateRawSync } from "node:zlib";

import { bakeCache } from "./bakeCache";

/**
 * The parent loads this before the Gallery and its readers. A process inherits
 * that input interval from the parent, which checks it again before accepting
 * the process's verdicts.
 */
export const initialBakeInputs: string | null =
  process.argv[2] === "--child" ? null : bakeCache.loadDigest();

/**
 * Capture the CommonJS output the launcher serves while loading the catalog.
 * The process uses the same launcher, source URLs and Node resolution. Sharing
 * the emit avoids running the TypeScript loader again in every replacement.
 * The parent still verifies its input interval before promoting any result.
 */
export const bakeModules: ((jobs: number) => Buffer | undefined) | null =
  initialBakeInputs === null ? null : captureModules();

function captureModules(): (jobs: number) => Buffer | undefined {
  const modules: Map<string, string> = new Map();
  const hook: ModuleHooks = registerHooks({
    load(url, context, nextLoad) {
      const result = nextLoad(url, context);
      if (
        result.format === "commonjs" &&
        /\.tsx?$/u.test(url) &&
        typeof result.source === "string"
      )
        modules.set(url, result.source);
      return result;
    },
  });
  return (jobs: number): Buffer | undefined => {
    hook.deregister();
    if (jobs === 0) {
      modules.clear();
      return undefined;
    }
    const bytes: Buffer = serialize(modules);
    modules.clear();
    return deflateRawSync(bytes, { level: 1 });
  };
}
