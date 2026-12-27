import assert from "node:assert/strict";
import path from "node:path";

import { overlayFolder } from "./overlayFolder.ts";

/** Take only a named file or subtree from an earlier revision, including its removals. */
export async function overlayRevision(
  stored: Map<string, string>,
  root: string,
  argument: string,
  load: (tree: string, name: string) => Promise<ReadonlyMap<string, string>>,
): Promise<void> {
  const match = /^([a-f0-9]{7,40}\^?):(packages\/.+)$/u.exec(argument);
  assert(match, `Expected a revision and a package path: ${argument}`);
  const name = match[2]!;
  const folder = name.endsWith("/");
  const target = path.resolve(root, name);
  assert(target.startsWith(path.resolve(root, "packages") + path.sep));
  assert.equal(path.relative(root, target).split(path.sep).join("/") + (folder ? "/" : ""), name);
  const sources = await load(match[1]!, name);
  if (folder) {
    assert(sources.size || [...stored.keys()].some((key) => key.startsWith(target + path.sep)),
      `Neither revision holds ${name}`);
    overlayFolder(stored, target, sources.keys(), (file) => sources.get(file)!);
  } else {
    const source = sources.get(target);
    if (source === undefined)
      assert(!sources.size && stored.delete(target), `No matching file in either revision: ${name}`);
    else stored.set(target, source);
  }
}
