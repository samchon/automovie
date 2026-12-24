import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { classifyRecoveryVertexLink } from "./classifyRecoveryVertexLink";
import { linkRecoveryTriangle } from "./linkRecoveryTriangle";

describe("linkRecoveryTriangle", (): void => {
  function prepare(): {
    links: Map<number, Map<number, Set<number>>>;
    add: (triangle: readonly number[]) => boolean;
  } {
    const links: Map<number, Map<number, Set<number>>> = new Map();
    function linkOf(vertex: number): Map<number, Set<number>> {
      const link: Map<number, Set<number>> = links.get(vertex) ?? new Map();
      links.set(vertex, link);
      return link;
    }
    return { links, add: (triangle: readonly number[]): boolean => linkRecoveryTriangle(linkOf, triangle) };
  }

  test("closes a circle around every corner of a tetrahedron", (): void => {
    const { links, add } = prepare();
    for (const triangle of [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]])
      assert.equal(add(triangle), false);
    assert.deepEqual([...links.keys()].sort(), [0, 1, 2, 3]);
    for (const link of links.values())
      assert.equal(classifyRecoveryVertexLink(link).kind, "circle");
  });

  test("names a repeated face in every turn and direction", (): void => {
    for (const again of [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]]) {
      const { add } = prepare();
      assert.equal(add([0, 1, 2]), false);
      assert.equal(add([0, 1, 3]), false);
      assert.equal(add(again), true);
    }
  });
});
