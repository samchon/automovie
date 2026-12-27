import assert from "node:assert/strict";
import path from "node:path";

/**
 * Replace one subtree of the stored sources. A folder argument keeps the argument
 * list bounded on Windows, even when the change spans hundreds of modules.
 */
export function overlayFolder(
  stored: Map<string, string>,
  folder: string,
  files: Iterable<string>,
  read: (file: string) => string,
): void {
  const prefix = path.resolve(folder) + path.sep;
  const fresh = new Map<string, string>();
  for (const name of files) {
    if (!/(?<!\.test)\.tsx?$/u.test(name)) continue;
    const file = path.resolve(folder, name);
    assert(
      file.startsWith(prefix),
      `File outside the source directory: ${name}`,
    );
    fresh.set(file, read(file));
  }
  for (const file of stored.keys())
    if (file.startsWith(prefix)) stored.delete(file);
  for (const [file, contents] of fresh) stored.set(file, contents);
}
