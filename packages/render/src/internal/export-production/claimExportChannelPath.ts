import type { IExportChannelPathTrie } from "./IExportChannelPathTrie";

/**
 * Record `(source, path)` in `root` and return `true` when it was not yet
 * present, avoiding `JSON.stringify` tuple keys.
 */
export function claimExportChannelPath(
  root: IExportChannelPathTrie,
  source: readonly string[],
  path: string,
): boolean {
  let node: IExportChannelPathTrie = root;
  for (let i: number = 0; i < source.length; ++i) {
    const segment: string = source[i]!;
    let next: IExportChannelPathTrie | undefined = node.children.get(segment);
    if (next === undefined) {
      next = { children: new Map(), paths: new Set() };
      node.children.set(segment, next);
    }
    node = next;
  }
  if (node.paths.has(path)) return false;
  node.paths.add(path);
  return true;
}
