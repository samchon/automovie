import fs from "node:fs";
import path from "node:path";

/**
 * The repository's root directory: the nearest directory at or above this
 * file's that holds the workspace's `pnpm-workspace.yaml`.
 *
 * A scenario reaches the repository's own files from here without assuming
 * its own file's depth below the root.
 *
 * @returns The absolute root directory.
 * @throws {Error} When no directory up to the file system's root holds a `pnpm-workspace.yaml`.
 */
export function repositoryRoot(): string {
  let at: string = __dirname;
  for (;;) {
    if (fs.existsSync(path.join(at, "pnpm-workspace.yaml"))) return at;
    const up: string = path.dirname(at);
    if (up === at)
      throw new Error(
        `no pnpm-workspace.yaml at or above ${__dirname}: not inside the repository`,
      );
    at = up;
  }
}
