import assert from "node:assert/strict";
import path from "node:path";

import { overlayFolder } from "./overlayFolder.ts";

/** Resolve the selected paths together but apply edits, including removals, in argument order. */
export async function overlayRevisions(
  stored: Map<string, string>,
  root: string,
  argumentsOfTree: readonly string[],
  load: (
    tree: string,
    names: readonly string[],
  ) => Promise<ReadonlyMap<string, string>>,
): Promise<void> {
  const paths = argumentsOfTree.map((name) => describePath(root, name));
  const tree = paths[0]!.revision;
  assert(paths.every(({ revision }) => tree === revision));
  const files = await load(tree, [...new Set(paths.map(({ name }) => name))]);
  const folders = new Map<string, Map<string, string>>();
  for (const { folder, target } of paths)
    if (folder) folders.set(target, new Map());
  for (const [file, source] of files) {
    if (/\.test\.tsx?$/u.test(file)) continue;
    for (
      let dir = path.dirname(file);
      dir !== path.dirname(dir);
      dir = path.dirname(dir)
    )
      folders.get(dir)?.set(file, source);
  }
  for (const { folder, name, target } of paths) {
    if (folder) apply(stored, name, true, target, folders.get(target)!);
    else {
      const source = files.get(target);
      if (source === undefined)
        assert(![...files.keys()].some((file) => file.startsWith(target + path.sep)), `Expected a file: ${name}`);
      apply(
        stored,
        name,
        false,
        target,
        source === undefined ? new Map() : new Map([[target, source]]),
      );
    }
  }
}

function describePath(root: string, argument: string) {
  const match = /^([a-f0-9]{7,40}\^?):(packages\/.+)$/u.exec(argument);
  assert(match, `Expected a revision and a package path: ${argument}`);
  const name = match[2]!;
  const folder = name.endsWith("/");
  const target = path.resolve(root, name);
  assert(target.startsWith(path.resolve(root, "packages") + path.sep));
  assert.equal(
    path.relative(root, target).split(path.sep).join("/") + (folder ? "/" : ""),
    name,
  );
  return { revision: match[1]!, name, folder, target };
}

function apply(
  stored: Map<string, string>, name: string, folder: boolean, target: string, sources: ReadonlyMap<string, string>,
): void {
  if (folder) {
    assert(
      sources.size || [...stored.keys()].some((key) => key.startsWith(target + path.sep)),
      `Neither revision holds ${name}`,
    );
    overlayFolder(stored, target, sources.keys(), (file) => sources.get(file)!);
  } else {
    const source = sources.get(target);
    if (source === undefined)
      assert(!sources.size && stored.delete(target), `No matching file in either revision: ${name}`);
    else stored.set(target, source);
  }
}
