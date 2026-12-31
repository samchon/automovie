import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { measureMpfb } from "./measureMpfb";

/** A tapered column four metres tall, twice as broad at the base and twice as deep at the top. */
const column: Float64Array = new Float64Array([
  -1, -0.5, -1, 1, -0.5, -1, 1, 0.5, -1, -1, 0.5, -1,
  -0.5, -1, 3, 0.5, -1, 3, 0.5, 1, 3, -0.5, 1, 3,
]);
const faces: number[][] = [
  [3, 2, 1, 0], [4, 5, 6, 7],
  [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7],
];

function check(actual: number[], expected: number[]): void {
  assert.equal(actual.length, expected.length);
  // Absolute round-off allowance in fractions of stature for the affine fixtures.
  for (const [i, value] of actual.entries())
    assert.ok(Math.abs(value - expected[i]!) < 1e-12, `row ${i}: ${value} vs ${expected[i]}`);
}

describe("measureMpfb", () => {
  it("cuts a taper in both views independent of scale, translation and face order", () => {
    const levels: number[] = [0.25, 0.5, 0.75];
    // The widths are 1.75, 1.5 and 1.25 metres. Depths run in reverse.
    const expected: number[] = [7 / 16, 3 / 8, 5 / 16, 5 / 16, 3 / 8, 7 / 16];
    check(measureMpfb(column, faces, levels), expected);
    const transformed: Float64Array = column.map((x: number): number => 0.7 * x + 2.6);
    const triangles: number[][] = faces.flatMap(([a, b, c, d]: number[]): number[][] =>
      [[a!, b!, c!], [a!, c!, d!]]);
    check(measureMpfb(transformed, triangles.reverse(), levels), expected);
  });

  it("excludes separated runs in front but joins the same pieces overlapping in profile", () => {
    const vertices: number[] = [...column];
    const pieces: number[][] = [...faces];
    for (const sign of [-1, 1]) {
      const offset: number = vertices.length / 3;
      vertices.push(...column.map((x: number, i: number): number =>
        x + (i % 3 === 0 ? 3 * sign : i % 3 === 1 ? sign : 0)));
      for (const face of faces) pieces.push(face.map((i: number): number => i + offset));
    }
    // At half height the central 1.5 m overlaps both 1.5 m side projections
    // centred one metre either side. The union spans 3.5 m.
    check(measureMpfb(new Float64Array(vertices), pieces, [0.5]), [3 / 8, 7 / 8]);
  });

  it("includes the crossing of the internal diagonal on a non-planar quad", () => {
    const panel: Float64Array = new Float64Array([
      0, 0, 0, 0, 0.25, 1, 1, 1, 2, 0.25, 0, 1,
    ]);
    // The two boundary vertices reach only 0.25 m, but the diagonal
    // passes through (0.5, 0.5, 1). The standing height is 2 m.
    check(measureMpfb(panel, [[0, 1, 2, 3]], [0.5]), [0.25, 0.25]);
  });

  it("keeps the exact outline at a vertex ring and ignores coplanar faces", () => {
    const vertices: Float64Array = new Float64Array([
      0, 0, 0, -2, -1, 2, 2, -1, 2, 2, 1, 2, -2, 1, 2, 0, 0, 4,
    ]);
    const belt: number[][] = [[1, 2, 3, 4]];
    for (const i of [1, 2, 3, 4]) belt.push([0, i, i % 4 + 1], [5, i % 4 + 1, i]);
    check(measureMpfb(vertices, belt, [0.25, 0.5, 0.75]), [0.5, 1, 0.5, 0.25, 0.5, 0.25]);
  });

  it("checks both physical spans even when a midpoint crossing cancels", () => {
    const overflow: Float64Array = column.slice();
    overflow[1] = -Number.MAX_VALUE;
    overflow[13] = Number.MAX_VALUE;
    assert.throws(() => measureMpfb(overflow, faces, [0.5]), /section crossing/);
    // A large span in a single view still has a finite width and ratio.
    const wide: Float64Array = column.map((x: number, i: number): number =>
      i % 3 === 1 ? x * (Number.MAX_VALUE / 2) : x);
    const [width, depth] = measureMpfb(wide, faces, [0.5]);
    check([width!, depth! / (Number.MAX_VALUE / 2)], [3 / 8, 3 / 8]);
  });

  it("refuses missing sections, unusable heights and invalid indices", () => {
    assert.throws(() => measureMpfb(column, faces.slice(0, 2), [0.5]), /silhouette/);
    assert.throws(() => measureMpfb(column, [[0, 1, 8]], [0.5]), /Vertex index 8 out of bounds/);
    assert.throws(() => measureMpfb(new Float64Array(9), [[0, 1, 2]], [0.5]), /stature/);
    for (const levels of [[0], [1], [0.5, 0.5], [0.6, 0.5]])
      assert.throws(() => measureMpfb(column, faces, levels), /ascending levels/);
    const overflow: Float64Array = column.slice();
    overflow[0] = -Number.MAX_VALUE;
    overflow[12] = Number.MAX_VALUE;
    assert.throws(() => measureMpfb(overflow, faces, [0.5]), /section crossing/);
  });
});
