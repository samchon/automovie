import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseSurface } from "./ILooseSurface";
import { cordChains } from "./cordChains";
import { looseCord } from "./looseCord";
import { looseSheet } from "./looseSheet";
import { looseVolume } from "./looseVolume";

/** Draw a surface, check that it is closed and turned outward, and return its volume. */
function volumeOf({ place, points, triangles }: ILooseSurface, at: readonly number[]): number {
  const positions: Float32Array = new Float32Array(3 * points.length);
  const normals: Float32Array = new Float32Array(3 * points.length);
  place(Float32Array.from(at), positions, normals);
  const corner = (vertex: number): readonly number[] => [...positions.subarray(3 * vertex, 3 * vertex + 3)];
  const name = (vertex: number): string => corner(vertex).map((value): string => (Math.round(value * 1e5) + 0).toString()).join(" ");
  const edges: Map<string, number> = new Map();
  let volume: number = 0;
  for (let first: number = 0; first < triangles.length; first += 3) {
    const [a, b, c]: readonly number[] = triangles.slice(first, first + 3);
    for (const [from, to] of [[a!, b!], [b!, c!], [c!, a!]] as const) {
      const [one, other]: readonly [string, string] = [name(from), name(to)];
      // Both sides of a closed surface pass each edge once, in opposite directions.
      edges.set(`${one}|${other}`, (edges.get(`${one}|${other}`) ?? 0) + 1);
      edges.set(`${other}|${one}`, (edges.get(`${other}|${one}`) ?? 0) - 1);
    }
    const [p, q, s]: readonly (readonly number[])[] = [corner(a!), corner(b!), corner(c!)];
    const area: readonly number[] = [
      (q![1]! - p![1]!) * (s![2]! - p![2]!) - (q![2]! - p![2]!) * (s![1]! - p![1]!),
      (q![2]! - p![2]!) * (s![0]! - p![0]!) - (q![0]! - p![0]!) * (s![2]! - p![2]!),
      (q![0]! - p![0]!) * (s![1]! - p![1]!) - (q![1]! - p![1]!) * (s![0]! - p![0]!),
    ];
    volume += (p![0]! * area[0]! + p![1]! * area[1]! + p![2]! * area[2]!) / 6;
    const facing: number = [0, 1, 2].reduce((sum, axis): number => sum + normals[3 * a! + axis]! * area[axis]!, 0);
    if (Math.hypot(...area) > 1e-9) assert.ok(facing > 0, `triangle ${first / 3} is turned against its normal`);
  }
  assert.ok([...edges.values()].every((sum): boolean => sum === 0), "the surface is open");
  return volume;
}

/** Two triangles over the unit square in the plane of x and y. */
const SQUARE: readonly number[] = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0];

/** Area of the section of a cord of 32 sides for each square of its radius. */
const SECTION: number = 16 * Math.sin(Math.PI / 16);

describe("surfaces of loose matter", (): void => {
  test("draws a sheet as a closed shell of its thickness, also where it is cut apart", (): void => {
    assert.ok(Math.abs(volumeOf(looseSheet([0, 1, 2, 0, 2, 3], 0.1, 4), SQUARE) - 0.1) < 1e-6);
    // Both triangles have points of their own now and lie 1 m from each other.
    const apart: readonly number[] = [0, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 0, 1, 0, -1, 1, 0];
    assert.ok(Math.abs(volumeOf(looseSheet([0, 1, 2, 3, 4, 5], 0.1, 6), apart) - 0.1) < 1e-6);
  });

  test("draws the outer faces of tetrahedra, whichever way their points are counted", (): void => {
    const places: readonly number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1];
    for (const cells of [[0, 1, 2, 3, 1, 2, 3, 4], [1, 0, 2, 3, 2, 1, 3, 4]]) {
      const surface: ILooseSurface = looseVolume(cells, places);
      assert.equal(surface.triangles.length, 18);
      // A corner of a cube is a sixth of it, and the tetrahedron on it a third.
      assert.ok(Math.abs(volumeOf(surface, places) - 0.5) < 1e-6);
    }
  });

  test("draws an open cord with two ends and a closed one with none", (): void => {
    const area: number = SECTION * 0.01;
    assert.ok(Math.abs(volumeOf(looseCord([0, 1, 1, 2], (): number => 0.1, [0, 0, 0, 0, 1, 0, 0, 2, 0]), [0, 0, 0, 0, 1, 0, 0, 2, 0]) - 2 * area) < 1e-6);
    // Half a ball on each end adds almost a whole one, which its flat sides fall short of.
    const line: readonly number[] = [0, 0, 0, 0, 1, 0, 0, 2, 0];
    const ball: number = volumeOf(looseCord([0, 1, 1, 2], (): number => 0.1, line, "round"), line) - 2 * area;
    assert.ok(ball > 0.8 * (4 / 3) * Math.PI * 0.001 && ball < (4 / 3) * Math.PI * 0.001);
    // A ring that leaves its plane, so the last side of the tube does not meet the first by itself.
    const ring: readonly number[] = Array.from({ length: 16 }, (_, i): readonly number[] =>
      [Math.cos((Math.PI * i) / 8), Math.sin((Math.PI * i) / 8), 0.3 * Math.sin((Math.PI * i) / 4)]).flat();
    const cells: readonly number[] = Array.from({ length: 16 }, (_, i): readonly number[] => [i, (i + 1) % 16]).flat();
    assert.ok(volumeOf(looseCord(cells, (): number => 0.05, ring), ring) > 0);
  });

  test("draws a cord of changing radius as cones, whose normals stand square to their sides", (): void => {
    const places: readonly number[] = [0, 0, 0, 0, 1, 0, 0, 2, 0];
    const surface: ILooseSurface = looseCord([0, 1, 1, 2], (point): number => 0.3 - 0.1 * point, places);
    const volume: number = [[0.3, 0.2], [0.2, 0.1]].reduce((sum, [a, b]): number => sum + (SECTION / 3) * (a! * a! + a! * b! + b! * b!), 0);
    assert.ok(Math.abs(volumeOf(surface, places) - volume) < 1e-6);
    const normals: Float32Array = new Float32Array(3 * surface.points.length);
    surface.place(Float32Array.from(places), new Float32Array(normals.length), normals);
    // The radius loses 0.1 in each metre, so the side leans back by that slope.
    assert.ok(Math.abs(normals[1]! - 0.1 / Math.hypot(1, 0.1)) < 1e-6, `${normals[1]}`);
  });

  test("lays the pieces of a cut cord end to end, in whatever order and direction they come", (): void => {
    assert.deepEqual(cordChains([1, 2, 1, 0, 4, 3]), [{ points: [2, 1, 0], closed: false }, { points: [4, 3], closed: false }]);
    assert.deepEqual(cordChains([0, 1, 1, 2, 2, 0]), [{ points: [0, 1, 2, 0], closed: true }]);
    // Three pieces meet in point 1, and each is a chain.
    assert.deepEqual(cordChains([0, 1, 1, 2, 1, 3]).map(({ points }) => points), [[0, 1], [1, 2], [1, 3]]);
  });
});
