import assert from "node:assert/strict";
import { test } from "vitest";

import { walkRecoveryComponents } from "./walkRecoveryComponents";

test("walks each component breadth first from its earliest listed node", (): void => {
  const graph: Map<string, string[]> = new Map([
    ["a", ["c", "b"]],
    ["b", ["a", "d"]],
    ["c", ["a"]],
    ["d", ["b"]],
    ["x", ["x"]],
  ]);
  const at = (node: string): string[] => graph.get(node)!;
  assert.deepEqual(walkRecoveryComponents(["x", "a", "d"], at), [["x"], ["a", "c", "b", "d"]]);
  assert.deepEqual(walkRecoveryComponents(["d", "a"], at), [["d", "b", "a", "c"]]);
  assert.deepEqual(walkRecoveryComponents([], at), []);
});
