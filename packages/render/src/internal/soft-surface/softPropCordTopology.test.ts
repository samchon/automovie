import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { softPropCordTopology } from "./softPropCordTopology";

describe("softPropCordTopology", (): void => {
  test("joins the rings and closes the ends of an open cord with every edge used twice", (): void => {
    const [rings, sides]: [number, number] = [4, 5];
    const { indices } = softPropCordTopology(rings, sides, true);
    assert.equal(indices.length, 3 * (2 * (rings - 1) * sides + 2 * (sides - 2)));
    // The seam and the ends repeat vertices of the rings; weld them and count edges.
    const weld = (vertex: number): number => {
      const body: number = rings * (sides + 1);
      if (vertex >= body + sides) return (rings - 1) * sides + (vertex - body - sides);
      if (vertex >= body) return vertex - body;
      return Math.floor(vertex / (sides + 1)) * sides + ((vertex % (sides + 1)) % sides);
    };
    const edges: Map<string, number> = new Map();
    for (let i: number = 0; i < indices.length; i += 3)
      for (let k: number = 0; k < 3; ++k) {
        const edge: string = `${weld(indices[i + k]!)}>${weld(indices[i + ((k + 1) % 3)]!)}`;
        edges.set(edge, (edges.get(edge) ?? 0) + 1);
      }
    for (const [edge, count] of edges) {
      assert.equal(count, 1);
      assert.ok(edges.has(edge.split(">").reverse().join(">")), edge);
    }
  });

  test("leaves a ring without ends", (): void => {
    assert.equal(softPropCordTopology(4, 5, false).indices.length, 3 * 2 * 3 * 5);
  });
});
