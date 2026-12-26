import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieViewerInspectorPathNode } from "../../inspector/IAutoMovieViewerInspectorPathNode";
import { buildInspectorPathTree } from "./buildInspectorPathTree";
import { markInspectorPaths } from "./markInspectorPaths";

test("a filter keeps the nodes that hold its text and those above them, each with all paths under it, and asks each once", (): void => {
  const tree: IAutoMovieViewerInspectorPathNode[] = buildInspectorPathTree(["hero/Torso/arm", "hero/Torso/leg", "hero/head", "pipe"]);
  let asked: number = 0;
  function watch(nodes: readonly IAutoMovieViewerInspectorPathNode[]): void {
    for (const node of nodes) {
      const { path } = node;
      Object.defineProperty(node, "path", {
        get: (): string => {
          ++asked;
          return path;
        },
      });
      watch(node.children);
    }
  }
  watch(tree);
  const read = (needle: string): [string, number][] =>
    [...markInspectorPaths(tree, needle)].map(([{ name }, count]): [string, number] => [name, count])
      .sort(([a], [b]): number => a < b ? -1 : 1);
  assert.deepEqual(read("leg"), [["Torso", 2], ["hero", 4], ["leg", 0]]);
  // The four leaves. What lies above a kept one is kept without asking.
  assert.equal(asked, 4);
  assert.deepEqual(read("torso").map(([name]): string => name), ["Torso", "arm", "hero", "leg"]);
  assert.equal(read("").length, 6);
  assert.deepEqual(read("wing"), []);
});
