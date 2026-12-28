import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSoftBodySurface, IAutoMovieSoftBounds } from "@automovie/interface";
import * as THREE from "three";

import type { ISoftPropCordSurface } from "./ISoftPropCordSurface";
import { findSoftPropCordFault } from "./findSoftPropCordFault";
import { softPropCordSurface } from "./softPropCordSurface";

function cord(positions: number[]): IAutoMovieSoftBodySurface {
  return { domain: "rope", step: 7, bounds: null, mesh: { positions, normals: null, uvs: null, indices: null, skin: null } };
}

function built(surface: IAutoMovieSoftBodySurface, radius: number | number[]): ISoftPropCordSurface {
  const result: ISoftPropCordSurface | null = softPropCordSurface(surface, { radius }, undefined);
  assert.ok(result !== null);
  return result;
}

describe("softPropCordSurface", (): void => {
  test("stops at the first overflowing coordinate after radius and twist admission", (): void => {
    const costs: number[] = [];
    for (const n of [8, 16]) {
      const raw = new Array<number>(3 * n).fill(0);
      let reads = 0;
      const input = cord(new Proxy(raw, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      }));
      const sizes = new Array<number>(n).fill(0);
      sizes[n - 1] = 0.1;
      for (const at of [0, raw.length - 1]) {
        raw[at] = 1e39;
        reads = 0;
        assert.match(findSoftPropCordFault(input, sizes)!, /beyond the range/u);
        costs.push(reads);
        reads = 0;
        assert.match(findSoftPropCordFault(input, sizes, [0])!, /one angle/u);
        sizes[0] = -0.1;
        assert.match(findSoftPropCordFault(input, sizes, [0])!, /unindexed cord/u);
        assert.equal(reads, 0);
        sizes[0] = 0;
        raw[at] = 0;
      }
      assert.equal(findSoftPropCordFault(input, sizes), null);
    }
    assert.deepEqual(costs, [1, 24, 1, 48]);
  });

  test("preserves the first radius and twist of a run of coincident particles", (): void => {
    const source = cord([0, 0, 0, 1, 0, 0, 1, 0, 0, 2, 0, 0]);
    const compact = cord([0, 0, 0, 1, 0, 0, 2, 0, 0]);
    const actual = softPropCordSurface(source, { radius: [0.1, 0.2, 0.05, 0.15], twist: [0, 1, 2, 3] }, undefined);
    const expected = softPropCordSurface(compact, { radius: [0.1, 0.2, 0.15], twist: [0, 1, 3] }, undefined);
    assert.ok(actual && expected);
    assert.deepEqual(actual, expected);
  });

  test("accepts a radius vector longer than the argument stack even for collapsed lines", (): void => {
    const size = 150000;
    const input = cord(new Array<number>(3 * size).fill(0));
    const radii = new Array<number>(size).fill(0);
    radii[size - 1] = 0.1;
    assert.equal(findSoftPropCordFault(input, radii), null);
    assert.equal(softPropCordSurface(input, { radius: radii }, undefined), null);
  });

  test("draws a straight cord round to half a pixel of 200, with flat ends", (): void => {
    // The repeated middle particle collapses to one ring.
    const result: ISoftPropCordSurface = built(cord([0, 0, 0, 1, 0, 0, 1, 0, 0, 2, 0, 0]), 0.25);
    const { positions, normals, uvs } = result.surface.mesh;
    const { ringCount, sides, capped } = result.topology;
    // pi / acos(1 - 1/200) = 31.4.
    assert.deepEqual([ringCount, sides, capped], [3, 32, true]);
    assert.equal(positions.length, 3 * (3 * 33 + 2 * 32));
    for (let vertex: number = 0; vertex < 99; ++vertex) {
      const [x, y, z] = positions.slice(vertex * 3, vertex * 3 + 3);
      assert.ok(Math.abs(x! - Math.floor(vertex / 33)) < 1e-6);
      assert.ok(Math.abs(AutoMovieGeometryMath.hypot(y!, z!) - 0.25) < 1e-6);
      assert.equal(Math.fround(x!), x);
      assert.ok(Math.abs(uvs![vertex * 2]! - (vertex % 33) / 32) < 1e-6);
      assert.ok(Math.abs(uvs![vertex * 2 + 1]! - x!) < 1e-6);
    }
    assert.deepEqual([normals![99 * 3], normals![(99 + 32) * 3]], [-1, 1]);
    assert.deepEqual(result.source, { radius: 0.25, points: [0, 0, 0, 1, 0, 0, 2, 0, 0] });
    assert.deepEqual([result.surface.domain, result.surface.step, result.surface.mesh.skin], ["rope", 7, null]);
  });

  test("bounds the uploaded vertices and turns every triangle outwards", (): void => {
    const result: ISoftPropCordSurface = built(cord([0, 0, 0, 1, 0.4, 0, 2, 0, 0.5]), 0.1);
    const { positions, normals, indices } = result.surface.mesh;
    const bounds: IAutoMovieSoftBounds | null = result.surface.bounds;
    assert.ok(bounds !== null && indices !== null && normals !== null);
    const xs: number[] = Array.from(positions).filter((_: number, i: number): boolean => i % 3 === 0);
    assert.deepEqual([bounds.min.x, bounds.max.x], [Math.min(...xs), Math.max(...xs)]);
    const at = (list: ArrayLike<number>, i: number): THREE.Vector3 => new THREE.Vector3(list[i * 3], list[i * 3 + 1], list[i * 3 + 2]);
    for (let i: number = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3) as [number, number, number];
      const face: THREE.Vector3 = at(positions, b).sub(at(positions, a)).cross(at(positions, c).sub(at(positions, a)));
      assert.ok(face.dot(at(normals, a)) > 0);
    }
  });

  test("keeps the particles on a curve whose chords stay within the error", (): void => {
    // A quarter circle of 1 m in six spans.
    const arc = (angle: number): number[] => [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle), 0];
    const particles: number[] = Array.from({ length: 7 }, (_: unknown, i: number): number[] => arc((i / 12) * Math.PI)).flat();
    const points: readonly number[] = Array.from(built(cord(particles), 0.02).source.points);
    for (let i: number = 0; i < particles.length; i += 3)
      assert.ok(points.some((_: number, k: number): boolean => k % 3 === 0 && [0, 1, 2].every((n) => points[k + n] === particles[i + n])));
    for (let k: number = 0; k + 5 < points.length; k += 3) {
      const middle: number = AutoMovieGeometryMath.hypot((points[k]! + points[k + 3]!) / 2, (points[k + 1]! + points[k + 4]!) / 2);
      // Half a pixel of 200, and what the curve itself leaves the circle by.
      assert.ok(Math.abs(middle - 1) < 0.0001 + 0.0002, `${middle}`);
    }
  });

  test("tapers to a point and leans its normals towards it", (): void => {
    const result: ISoftPropCordSurface = built(cord([0, 0, 0, 1, 0, 0, 2, 0, 0]), [0.2, 0.1, 0]);
    const { positions, normals } = result.surface.mesh;
    const size: number = result.topology.sides + 1;
    assert.deepEqual(
      [0, 1, 2].map((ring: number): number => Math.round(1e6 * AutoMovieGeometryMath.hypot(positions[ring * size * 3 + 1]!, positions[ring * size * 3 + 2]!)) / 1e6),
      [0.2, 0.1, 0],
    );
    for (const ring of [0, 1, 2]) assert.ok(Math.abs(normals![ring * size * 3]! - 0.1 / AutoMovieGeometryMath.hypot(1, 0.1)) < 1e-6);
    assert.deepEqual(result.source.radius, [0.2, 0.1, 0]);
    assert.match(findSoftPropCordFault(cord([0, 0, 0, 1, 0, 0]), [0.1])!, /one for each particle/u);
  });

  test("joins a ring without a jump in its section", (): void => {
    // A closed path that leaves its plane, so its frames do turn.
    const particles: number[] = Array.from({ length: 13 }, (_: unknown, i: number): number[] => {
      const angle: number = ((i % 12) / 6) * Math.PI;
      return [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle), 0.3 * AutoMovieGeometryMath.sin(2 * angle)];
    }).flat();
    const result: ISoftPropCordSurface = built(cord(particles), 0.05);
    const { positions } = result.surface.mesh;
    const { ringCount, sides, capped } = result.topology;
    assert.equal(capped, false);
    assert.equal(positions.length, 3 * ringCount * (sides + 1));
    const end: number = (ringCount - 1) * (sides + 1) * 3;
    for (let i: number = 0; i < 3 * (sides + 1); ++i) assert.ok(Math.abs(positions[i]! - positions[end + i]!) < 1e-6);
  });

  test("ends in half a ball where it is told to, with the texture running on", (): void => {
    const line: IAutoMovieSoftBodySurface = cord([0, 0, 0, 1, 0, 0]);
    const result: ISoftPropCordSurface = softPropCordSurface(line, { radius: 0.25, ends: "round" }, undefined)!;
    const { positions, normals, uvs } = result.surface.mesh;
    const { ringCount, sides, capped } = result.topology;
    assert.deepEqual([ringCount, sides, capped], [2 + 2 * 8, 32, false]);
    assert.deepEqual([result.surface.bounds!.min.x, result.surface.bounds!.max.x], [-0.25, 1.25]);
    for (let vertex: number = 0; vertex < positions.length / 3; ++vertex) {
      const [x, y, z] = positions.slice(vertex * 3, vertex * 3 + 3);
      const center: number = Math.min(1, Math.max(0, x!));
      assert.ok(Math.abs(AutoMovieGeometryMath.hypot(x! - center, y!, z!) - 0.25) < 1e-6);
      assert.ok(Math.abs(normals![vertex * 3]! - (x! - center) / 0.25) < 1e-6);
    }
    assert.ok(Math.abs(uvs![1]! + 0.125 * Math.PI) < 1e-6);
  });

  test("turns its section by the twist at each particle", (): void => {
    const line: IAutoMovieSoftBodySurface = cord([0, 0, 0, 1, 0, 0]);
    const read = (twist: number[]): number[][] => {
      const { surface, topology } = softPropCordSurface(line, { radius: 0.25, twist }, undefined)!;
      return [0, topology.sides + 1].map((vertex: number): number[] =>
        Array.from(surface.mesh.positions).slice(vertex * 3 + 1, vertex * 3 + 3));
    };
    const [still, turned] = [read([0, 0]), read([0, Math.PI / 2])];
    assert.deepEqual(turned[0], still[0]);
    // A quarter turn about +x carries y to z.
    assert.ok(AutoMovieGeometryMath.hypot(turned[1]![0]! + still[1]![1]!, turned[1]![1]! - still[1]![0]!) < 1e-6);
    assert.match(findSoftPropCordFault(line, 0.1, [0])!, /one angle for each particle/u);
  });

  test("takes as many sides as the view needs", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.01, 100);
    const sidesAt = (distance: number): number => {
      camera.position.set(0, 0, distance);
      camera.updateMatrixWorld(true);
      return softPropCordSurface(cord([-1, 0, 0, 0, 0, 0, 1, 0, 0]), { radius: 0.01 }, undefined, { camera, height: 1000 })!.topology.sides;
    };
    // At 1 m a pixel is 2 mm and the cord 10 pixels wide: pi / acos(1 - 0.99 / 10).
    assert.deepEqual([sidesAt(0.11), sidesAt(1), sidesAt(50)], [23, 8, 3]);
  });

  test("reuses the previous topology only for the same rings and sides", (): void => {
    const first: ISoftPropCordSurface = built(cord([0, 0, 0, 1, 0, 0, 2, 0, 0]), 0.1);
    const same: ISoftPropCordSurface | null = softPropCordSurface(cord([0, 1, 0, 1, 1, 0, 2, 1, 0]), { radius: 0.1 }, first.topology);
    assert.equal(same?.topology, first.topology);
    const longer: ISoftPropCordSurface | null = softPropCordSurface(cord([0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0]), { radius: 0.1 }, first.topology);
    assert.notEqual(longer?.topology, first.topology);
    assert.equal(longer?.topology.ringCount, 4);
  });

  test("returns null for a cord collapsed onto one particle", (): void => {
    assert.equal(softPropCordSurface(cord([1, 2, 3, 1, 2, 3]), { radius: 0.1 }, undefined), null);
  });

  test("draws nothing of a surface that is no cord, and says why", (): void => {
    const line: IAutoMovieSoftBodySurface = cord([0, 0, 0, 1, 0, 0]);
    const other: RegExp = /needs an unindexed cord/u;
    const cases: readonly (readonly [IAutoMovieSoftBodySurface, number, RegExp])[] = [
      // 1e-46 is zero in Float32, and 1e39 is past its range.
      [line, 0, other], [line, 1e-46, other], [cord([0, 0, 0]), 0.1, other], [cord([0, 0, 0, 1, 0, 0, 1]), 0.1, other],
      [{ ...line, bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 0, z: 0 } } }, 0.1, other],
      [{ ...line, mesh: { ...line.mesh, indices: [0, 1, 0] } }, 0.1, other],
      [cord([0, 0, 0, 1e39, 0, 0]), 0.1, /beyond the range/u],
    ];
    for (const [surface, radius, why] of cases) {
      assert.equal(softPropCordSurface(surface, { radius }, undefined), null);
      assert.match(findSoftPropCordFault(surface, radius)!, why);
    }
    assert.equal(findSoftPropCordFault(line, 0.1), null);
  });

  test("produces exact flat and rounded cord surfaces while reading particle positions linearly", (): void => {
    const raw: number[] = Array.from({ length: 24 }, (_, i): readonly number[] => [i * 0.25, 0, 0]).flat();
    let positionReads: number = 0;
    const tracked: number[] = new Proxy(raw, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++positionReads;
        return Reflect.get(target, prop, target);
      },
    });
    const flat: ISoftPropCordSurface | null = softPropCordSurface(
      cord(tracked),
      { radius: 0.1, ends: "flat" },
      undefined,
    );
    assert.ok(flat !== null);
    assert.ok(positionReads <= raw.length * 2, `expected linear particle reads, got ${positionReads}`);
    positionReads = 0;

    const rounded: ISoftPropCordSurface | null = softPropCordSurface(
      cord(tracked),
      { radius: 0.1, ends: "round" },
      undefined,
    );
    assert.ok(rounded !== null);
    assert.ok(positionReads <= raw.length * 2, `expected linear particle reads, got ${positionReads}`);
    // Rounded domes extend exactly one radius (0.1 m) past each end of the flat tube.
    const flatBounds: IAutoMovieSoftBounds = flat.surface.bounds!;
    const roundBounds: IAutoMovieSoftBounds = rounded.surface.bounds!;
    assert.ok(Math.abs(roundBounds.min.x - (flatBounds.min.x - 0.1)) < 1e-5);
    assert.ok(Math.abs(roundBounds.max.x - (flatBounds.max.x + 0.1)) < 1e-5);
    assert.ok(Math.abs(roundBounds.min.y - flatBounds.min.y) < 1e-5);
    assert.ok(Math.abs(roundBounds.max.y - flatBounds.max.y) < 1e-5);
  });
});
