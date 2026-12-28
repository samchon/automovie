import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareSheetFall } from "./prepareSheetFall";

describe("prepareSheetFall", (): void => {
  /** A level square of a metre. Along its edges the farthest corner is two metres from the first one, so no way is longer than four. */
  const flat: readonly number[] = [0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1];
  const square = { triangles: Uint32Array.of(0, 1, 2, 1, 3, 2), rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1), flat: Float64Array.from(flat) };
  const [nodes, still]: [Int32Array, Float64Array] = [Int32Array.of(0, 1, 2, 3), new Float64Array(12)];
  const reach: number = 4;
  const falls = prepareSheetFall(square, nodes, new Float64Array(4).fill(0.1), [], [0, -9.81, 0]);

  /** The box of a cube of 20 cm around a place, seen from the middle of the square. */
  function cube(x: number, y: number, z: number): Float64Array {
    return Float64Array.from([-0.1, 0.1].flatMap((half) => [x + 0.5 + half, y + half, z + 0.5 + half]));
  }

  test("a sheet falls on beside what it cannot reach, and may come to lie on what is below it", (): void => {
    const half: number = 0.1 * Math.sqrt(3);
    assert.equal(falls(square.rest, still, cube(reach + half + 0.01, -10, 0), 0), true);
    assert.equal(falls(square.rest, still, cube(reach + half - 0.01, -10, 0), 0), false);
    assert.equal(falls(square.rest, still, cube(reach + half + 0.01, -10, 0), 0.02), false);
    assert.equal(falls(square.rest, still, cube(0, -10, 0), 0), false);
    assert.equal(falls(square.rest, still, cube(0, reach - 0.2, 0), 0), false);
    assert.equal(falls(square.rest, still, cube(0, reach + 0.2, 0), 0), true);
    assert.equal(falls(square.rest, still, new Float64Array(0), 0), true);
    assert.equal(falls(square.rest, still, Float64Array.of(-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity), 0), false);
  });

  test("a sheet that flies aside may come to lie on what stands there", (): void => {
    const drifts: Float64Array = Float64Array.from({ length: 12 }, (_, k) => (k % 3 === 0 ? 1 : 0));
    // Its last corner has fallen past the cube after 1.7 s, and it goes as many metres aside.
    assert.equal(falls(square.rest, drifts, cube(reach + 1, -10, 0), 0), false);
    assert.equal(falls(square.rest, drifts, cube(reach + 3, -10, 0), 0), true);
  });

  test("a sheet that is held, or a part of which may be borne, does not fall for ever", (): void => {
    const held = prepareSheetFall(square, nodes, Float64Array.of(0, 0.1, 0.1, 0.1), [], [0, -9.81, 0]);
    assert.equal(held(square.rest, still, new Float64Array(0), 0), false);
    // A second square lies twenty metres aside, and only that one has a cube below it.
    const both = {
      triangles: Uint32Array.from([...square.triangles, ...Array.from(square.triangles, (point) => point + 4)]),
      rest: Float64Array.from([...square.rest, ...Array.from(square.rest, (value, k) => value + (k % 3 === 0 ? 20 : 0))]),
      flat: Float64Array.from([...flat, ...flat]),
    };
    const eight: Int32Array = Int32Array.from({ length: 8 }, (_, point) => point);
    const parted = prepareSheetFall(both, eight, new Float64Array(8).fill(0.1), [], [0, -9.81, 0]);
    assert.equal(parted(both.rest, new Float64Array(24), cube(20, -10, 0), 0), false);
    assert.equal(parted(both.rest, new Float64Array(24), cube(10, -10, 0), 0), true);
    // What ties both makes one part, whose middle is above the cube between them.
    const tied = prepareSheetFall(both, eight, new Float64Array(8).fill(0.1), [{ a: 1, b: 4, long: 19 }], [0, -9.81, 0]);
    assert.equal(tied(both.rest, new Float64Array(24), cube(10, -10, 0), 0), false);
  });

  test("measures disconnected components via Dijkstra without re-scanning all edges per component", (): void => {
    const components: number = 25;
    const nodesPerComp: number = 4;
    const totalNodes: number = components * nodesPerComp;
    const triangles: number[] = [];
    const rest: number[] = [];
    const flatArr: number[] = [];
    for (let c: number = 0; c < components; ++c) {
      const base: number = c * nodesPerComp;
      const ox: number = c * 10;
      triangles.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      rest.push(ox, 0, 0, ox + 1, 0, 0, ox, 0, 1, ox + 1, 0, 1);
      flatArr.push(...flat);
    }
    let linkReads: number = 0;
    const link: { readonly a: number; readonly b: number; readonly long: number } = {
      get a(): number {
        ++linkReads;
        return 0;
      },
      b: 3,
      long: 1.5,
    };
    const fall = prepareSheetFall(
      { triangles: Uint32Array.from(triangles), rest: Float64Array.from(rest), flat: Float64Array.from(flatArr) },
      Int32Array.from({ length: totalNodes }, (_, i) => i),
      new Float64Array(totalNodes).fill(0.1),
      [link],
      [0, -9.81, 0],
    );
    // Bellman-Ford per component read every link at least 2*components = 50 times; building adjacency reads `link.a` once.
    assert.equal(linkReads, 1, `expected 1 link read during preparation, got ${linkReads}`);
    assert.equal(fall(Float64Array.from(rest), new Float64Array(3 * totalNodes), new Float64Array(0), 0), true);
  });
});
