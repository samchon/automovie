import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { classifyRecoveryVertexLink } from "./classifyRecoveryVertexLink";

describe("classifyRecoveryVertexLink", (): void => {
  function link(...faces: [number, number][]): Map<number, number[]> {
    const graph: Map<number, number[]> = new Map();
    for (const [a, b] of faces) {
      graph.set(a, [...(graph.get(a) ?? []), b]);
      graph.set(b, [...(graph.get(b) ?? []), a]);
    }
    return graph;
  }

  test("tells an interior fan from a border fan and names the ends of the border", (): void => {
    assert.deepEqual(classifyRecoveryVertexLink(link([1, 2], [2, 3], [3, 1])), { kind: "circle", ends: [] });
    assert.deepEqual(classifyRecoveryVertexLink(link([1, 2], [2, 3])), { kind: "path", ends: [1, 3] });
  });

  test("refuses two fans, a third face on one edge and an empty link", (): void => {
    assert.equal(classifyRecoveryVertexLink(link([1, 2], [3, 4])).kind, "other");
    assert.equal(classifyRecoveryVertexLink(link([1, 2], [2, 3], [3, 1], [4, 5], [5, 6], [6, 4])).kind, "other");
    assert.equal(classifyRecoveryVertexLink(link([1, 2], [1, 3], [1, 4])).kind, "other");
    assert.equal(classifyRecoveryVertexLink(new Map()).kind, "other");
  });
});
