import { writeFileSync } from "node:fs";
import { registerHooks } from "node:module";

/**
 * Record the installed packages a process loads.
 *
 * Node loads this file before the program with `--import`. On exit it writes
 * the names as a sorted JSON array to the file that `RECORDED_PACKAGES` names.
 */
const packages: Set<string> = new Set();
registerHooks({
  load(url, context, next) {
    // The innermost folder names the package under every package manager.
    const inside: string | undefined = url.split("/node_modules/").slice(1).at(-1);
    const name: string | undefined = inside?.match(/^(?:@[^/]+\/)?[^/]+/u)?.[0];
    if (name !== undefined) packages.add(name);
    return next(url, context);
  },
});
process.on("exit", (): void => {
  writeFileSync(
    process.env.RECORDED_PACKAGES!,
    JSON.stringify(
      [...packages].sort((a: string, b: string): number =>
        a < b ? -1 : a > b ? 1 : 0,
      ),
    ),
  );
});
