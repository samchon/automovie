import type { IAutoMovieSoftBodySurface, IAutoMovieSoftBounds } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISoftPropCordSurface } from "./ISoftPropCordSurface";
import { softPropCordSurface } from "./softPropCordSurface";

function cord(positions: number[]): IAutoMovieSoftBodySurface {
  return { domain: "rope", step: 7, bounds: null, mesh: { positions, normals: null, uvs: null, indices: null, skin: null } };
}

function built(surface: IAutoMovieSoftBodySurface, radius: number): ISoftPropCordSurface {
  const result: ISoftPropCordSurface | null = softPropCordSurface(surface, radius, undefined);
  assert.ok(result !== null);
  return result;
}

describe("softPropCordSurface", (): void => {
  test("rings a straight cord with nine Float32 vertices per particle at the radius from its axis", (): void => {
    // The repeated middle particle collapses to one ring.
    const result: ISoftPropCordSurface = built(cord([0, 0, 0, 1, 0, 0, 1, 0, 0, 2, 0, 0]), 0.25);
    const positions: number[] = result.surface.mesh.positions;
    assert.equal(positions.length, 3 * 9 * 3);
    for (let vertex: number = 0; vertex < 27; ++vertex) {
      const [x, y, z] = positions.slice(vertex * 3, vertex * 3 + 3);
      assert.ok(Math.abs(x - Math.floor(vertex / 9)) < 1e-6);
      assert.ok(Math.abs(Math.hypot(y, z) - 0.25) < 1e-6);
      assert.equal(Math.fround(x), x);
    }
    // The ninth side, at a full turn, is the seam copy of the first; sin(2π) leaves only rounding.
    for (let axis: number = 0; axis < 3; ++axis)
      assert.ok(Math.abs((positions[24 + axis] ?? NaN) - (positions[axis] ?? NaN)) < 1e-6);
    assert.deepEqual(result.source, { radius: 0.25, points: [0, 0, 0, 1, 0, 0, 2, 0, 0] });
    assert.deepEqual([result.surface.domain, result.surface.step, result.surface.mesh.skin], ["rope", 7, null]);
  });

  test("bounds the uploaded vertices and indexes two triangles per side between rings", (): void => {
    const result: ISoftPropCordSurface = built(cord([0, 0, 0, 2, 0, 0]), 0.5);
    const bounds: IAutoMovieSoftBounds | null = result.surface.bounds;
    const { indices, uvs } = result.surface.mesh;
    assert.ok(bounds !== null && indices !== null && uvs !== null);
    assert.deepEqual([bounds.min.x, bounds.max.x], [0, 2]);
    for (const value of [bounds.min.y, bounds.min.z]) assert.ok(Math.abs(value + 0.5) < 1e-6);
    for (const value of [bounds.max.y, bounds.max.z]) assert.ok(Math.abs(value - 0.5) < 1e-6);
    // One segment of eight sides: (0, 9, 1), (9, 10, 1) first.
    assert.deepEqual(indices.slice(0, 6), [0, 9, 1, 9, 10, 1]);
    assert.equal(indices.length, 8 * 6);
    assert.deepEqual(uvs.slice(0, 4), [0, 0, 0, 1 / 8]);
    assert.deepEqual(uvs.slice(18, 20), [1, 0]);
  });

  test("reuses the previous topology only at the same ring count", (): void => {
    const first: ISoftPropCordSurface = built(cord([0, 0, 0, 1, 0, 0, 2, 0, 0]), 0.1);
    const same: ISoftPropCordSurface | null = softPropCordSurface(cord([0, 1, 0, 1, 1, 0, 2, 1, 0]), 0.1, first.topology);
    assert.equal(same?.topology, first.topology);
    const longer: ISoftPropCordSurface | null = softPropCordSurface(cord([0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0]), 0.1, first.topology);
    assert.notEqual(longer?.topology, first.topology);
    assert.equal(longer?.topology.ringCount, 4);
  });

  test("returns null for a cord collapsed onto one particle", (): void => {
    assert.equal(softPropCordSurface(cord([1, 2, 3, 1, 2, 3]), 0.1, undefined), null);
  });

  test("refuses a non-cord surface, a radius that is not positive in Float32 and a particle past Float32 range", (): void => {
    const refused: RegExp = /needs an unindexed cord/u;
    assert.throws((): unknown => softPropCordSurface(cord([0, 0, 0, 1, 0, 0]), 0, undefined), refused);
    assert.throws((): unknown => softPropCordSurface(cord([0, 0, 0, 1, 0, 0]), 1e-46, undefined), refused);
    assert.throws((): unknown => softPropCordSurface(cord([0, 0, 0]), 0.1, undefined), refused);
    assert.throws((): unknown => softPropCordSurface(cord([0, 0, 0, 1, 0, 0, 1]), 0.1, undefined), refused);
    assert.throws(
      (): unknown => softPropCordSurface({ ...cord([0, 0, 0, 1, 0, 0]), bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 0, z: 0 } } }, 0.1, undefined),
      refused,
    );
    assert.throws(
      (): unknown => softPropCordSurface({ ...cord([0, 0, 0, 1, 0, 0]), mesh: { ...cord([0, 0, 0, 1, 0, 0]).mesh, indices: [0, 1, 0] } }, 0.1, undefined),
      refused,
    );
    assert.throws((): unknown => softPropCordSurface(cord([0, 0, 0, 1e39, 0, 0]), 0.1, undefined), /unrepresentable cord particle/u);
  });
});
