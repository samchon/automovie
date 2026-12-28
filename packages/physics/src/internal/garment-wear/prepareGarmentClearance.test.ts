import type { IAutoMovieGarmentSolver, IAutoMovieMeshPhysicalVertices } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsGarment } from "../../garment/AutoMoviePhysicsGarment";
import { findOverlaps } from "../loose-simulation/findOverlaps";
import { prepareGarmentClearance } from "./prepareGarmentClearance";
import { raiseObstacles } from "./raiseObstacles";
import { requestGarment } from "./requestGarment";

const fabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 200, weft: 200, shear: 20, bending: 1e-5, damping: 0.05, friction: 0.5,
};
/** A level square of two triangles that looks up. */
function square(half: number, y: number): { readonly positions: Float64Array; readonly indices: readonly number[] } {
  return {
    positions: Float64Array.of(-half, y, -half, -half, y, half, half, y, half, half, y, -half),
    indices: [0, 1, 2, 0, 2, 3],
  };
}
const floor = square(1, 0);

test("Prepare unchanged wearer clearance solids once across poses", () => {
  const builds: number[] = [];
  for (const count of [8, 16]) for (const origin of [0, 2 ** 24]) {
    const wearer = { ...square(1, origin), joints: {} };
    const props = { under: [], indices: floor.indices, count: 4 };
    function read(height: number, cloth = fabric) {
      const support = { wearer: { ...wearer, ...square(1, height) }, fabric: cloth, clearance: 0.002 };
      const prepared = prepareGarmentClearance({ ...props, support });
      assert.ok(prepared.success);
      return prepared.value;
    }
    let requests = 0;
    const inspect = read(origin, { ...fabric, get friction() { ++requests; return fabric.friction; } });
    assert.equal(requests, 0);
    const pose = square(0.125, origin).positions;
    const prior = [];
    const reference = [];
    for (let i = 0; i < count; ++i) {
      const high = i % 2 === 0;
      pose.set(square(0.125, origin + (high ? 0.0021 : 0.0015)).positions);
      const actual = inspect(pose);
      assert.equal(actual === null, high);
      prior.push(actual);
      reference.push(read(origin)(pose));
    }
    builds.push(requests);
    // Only the drawn copy loses the positive physical gap under translation.
    pose.set(square(0.125, origin + 0.0021).positions);
    assert.equal(inspect(Float64Array.from(Float32Array.from(pose))) === null, origin === 0);
    assert.ok(read(origin + 0.001)(pose));
    assert.equal(inspect(pose), null);
    pose.fill(0);
    assert.deepEqual(inspect(pose), read(origin)(pose));
    assert.deepEqual(prior, reference);
    assert.equal(inspect(square(0.125, origin + 0.0021).positions), null);
  }
  assert.deepEqual(builds, [1, 1, 1, 1]);
});

test("keeps both clearance bands when independent wearer faces touch and separate", () => {
  const failures: number[][] = [];
  const sources = ["front", "back"].flatMap((domain) => [0, 1, 2].map((id) => ({ domain, id })));
  const cases: (IAutoMovieMeshPhysicalVertices | undefined)[] = [
    undefined,
    { sources: [], vertices: Array(6).fill(null) },
    { sources, vertices: [0, 1, 2, 3, 4, 5] },
    { sources, vertices: [0, 1, 2, null, null, null] },
  ];
  for (const scale of [1, 8]) {
    const step = scale / 1024;
    const positions = [0, 0, 0, scale, 0, 0, 0, scale, 0];
    for (const [i, physicalVertices] of cases.entries()) {
      for (const separation of [0, 32 * step, 0]) {
        const wearer = {
          positions: [...positions, ...positions.map((v, k) => k % 3 === 2 ? v - separation : v)],
          indices: [0, 1, 2, 3, 5, 4], joints: {},
          ...(physicalVertices && { physicalVertices }),
        };
        const prepared = AutoMoviePhysicsGarment.prepareClearance({
          support: { wearer, fabric: { ...fabric, thickness: step }, clearance: 8 * step },
          under: [], indices: [0, 1, 2], count: 3,
        });
        assert.ok(prepared.success);
        for (const side of [1, -1]) for (const height of [4, 12, 4]) {
          const z = side * height * step - (side < 0 ? separation : 0);
          const pose = Float64Array.of(scale / 8, scale / 8, z, scale / 4, scale / 8, z, scale / 8, scale / 4, z);
          if ((prepared.value(pose) === null) !== (height > 8))
            failures.push([scale, i, separation, side, height]);
        }
      }
    }
  }
  assert.deepEqual(failures, []);
});

/** Whether a cloth of one square clears the floor and what lies on it. */
function clears(
  { positions, indices }: { readonly positions: Float64Array; readonly indices: readonly number[] },
  under: readonly IAutoMovieGarmentSolver.IObstacle[] = [],
): boolean {
  const prepared = prepareGarmentClearance({
    support: { wearer: { ...floor, joints: {} }, fabric, clearance: 0.002 },
    under,
    indices,
    count: positions.length / 3,
  });
  assert.ok(prepared.success);
  return prepared.value(positions) === null;
}

test("only a declared wearer seam carries the clearance band around a folded edge", () => {
  // Two faces meet along Y and point along +Z and +X. Only the joined
  // corner extends the offset into the quadrant with positive X and Z.
  const positions = [0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, -1];
  const step = 1 / 1024;
  const pose = Float64Array.of(4 * step, 0.125, 4 * step, 5 * step, 0.125, 4 * step, 4 * step, 0.25, 4 * step);
  const clear = (joined: boolean): boolean => {
    const sources = [0, 1, 1, 0].map((id, index) => ({ domain: joined || index < 2 ? "a" : "b", id }));
    const wearer = {
      positions, indices: [0, 1, 2, 4, 3, 5], joints: {},
      physicalVertices: { sources, vertices: [0, 1, null, 3, 2, null] },
    };
    const prepared = AutoMoviePhysicsGarment.prepareClearance({
      support: { wearer, fabric: { ...fabric, thickness: step }, clearance: 8 * step },
      under: [], indices: [0, 1, 2], count: 3,
    });
    assert.ok(prepared.success);
    return prepared.value(pose) === null;
  };
  assert.deepEqual([false, true, false].map(clear), [true, false, true]);
});

test("the skin clearance is a minimum for the middle surface of every fabric", (): void => {
  const step: number = 1 / 1024;
  const base: number = 4 * step;
  const failures: number[][] = [];
  for (const declared of [2, 5])
    for (const local of [2, 4, 8, 14]) {
      const clearance: number = declared * step;
      const thickness = { base, faces: Float64Array.of(local * step, local * step) };
      const required: number = Math.max(declared, local / 2);
      const triangles = Uint32Array.from(floor.indices);
      const support = { wearer: { ...floor, joints: {} }, fabric: { ...fabric, thickness: base }, clearance };
      const prepared = prepareGarmentClearance({ support, under: [], indices: floor.indices, count: 4, thickness });
      assert.ok(prepared.success);
      // Exercise the contact request too, where the actual panel thickness
      // already exists even for consumers with no clearance reader.
      const solids = raiseObstacles([{ ...floor, clearance }], thickness);
      for (const height of [required - 0.5, required + 0.5]) {
        const pose = square(0.125, height * step).positions;
        const given = requestGarment({
          type: "sheet", id: "piece", rest: pose, fixed: [], material: fabric.id,
          triangles, thickness: base, density: fabric.density, stretch: null, shear: null, bend: 0,
          panels: [{ from: 0, count: 2, thickness: local * step }],
        }, base, solids, [], [], { x: 0, y: 0, z: 0 }, 0.5);
        const direct: boolean = findOverlaps(given).length === 0;
        const checked: boolean = prepared.value(pose) === null;
        if (direct !== (height >= required) || checked !== direct)
          failures.push([declared, local, height, required, +direct, +checked]);
      }
    }
  assert.deepEqual(failures, []);
});

test("keeps clearance local to the thickness on each side of two layers", (): void => {
  const step: number = 1 / 1024;
  const base: number = 2 * step;
  const failures: number[][] = [];
  for (const thicker of ["upper", "lower"])
    for (const thickNear of [true, false]) {
      const shifted = (x: number, y: number): Float64Array =>
        square(0.125, y).positions.map((v, i) => i % 3 === 0 ? v + x : v);
      const indices = [...floor.indices, ...floor.indices.map((i) => i + 4)];
      const faces = Float64Array.from(thickNear ? [10, 10, 2, 2] : [2, 2, 10, 10], (v) => v * step);
      const bottom = {
        indices,
        positions: Float64Array.of(...shifted(-0.25, 0.125), ...shifted(0.25, 0.125)),
        clearance: base,
        thickness: thicker === "lower" ? { base, faces } : { base },
      };
      const props = {
        support: { wearer: { ...floor, joints: {} }, fabric: { ...fabric, thickness: base }, clearance: 6 * step },
        under: [bottom],
        thickness: thicker === "upper" ? { base, faces } : { base },
        indices,
        count: 8,
      };
      const prepared = prepareGarmentClearance(props);
      assert.ok(prepared.success);
      faces.fill(base);
      for (const span of [4, 8, 1, 4]) {
        const top = Float64Array.of(...shifted(-0.25, 0.125 + span * step), ...shifted(0.25, 0.125 + 12 * step));
        const clear: boolean = prepared.value(top) === null;
        if (clear !== (span >= (thickNear ? 6 : 2)))
          failures.push([Number(thicker === "upper"), Number(thickNear), span, Number(clear)]);
      }
    }
  assert.deepEqual(failures, []);
});

test("checks the two local half thicknesses of a folded sheet at its own contact", (): void => {
  const step: number = 1 / 1024;
  const base: number = 2 * step;
  const low = square(0.125, 0.125);
  const props = {
    support: { wearer: { ...floor, joints: {} }, fabric: { ...fabric, thickness: base }, clearance: 6 * step },
    under: [],
    indices: [...low.indices, ...low.indices.map((i) => i + 4)],
    count: 8,
    thickness: { base, faces: Float64Array.of(base, base, 10 * step, 10 * step) },
  };
  const prepared = prepareGarmentClearance(props);
  assert.ok(prepared.success);
  const clear = (span: number): boolean =>
    prepared.value(Float64Array.of(...low.positions, ...square(0.125, 0.125 + step * span).positions)) === null;
  assert.deepEqual([4, 8, 1, 4].map(clear), [false, true, false, false]);
});

test("a cloth is clear of what it lies on from the stated distance on", (): void => {
  assert.ok(clears(square(0.1, 0.0021)));
  assert.ok(!clears(square(0.1, 0.0015)));
  assert.ok(clears(square(0.1, 0.0021), [{ ...square(0.1, -0.001), clearance: 0.001 }]));
  assert.ok(!clears(square(0.1, 0.0021), [{ ...square(0.1, 0.0016), clearance: 0.001 }]));
});

test("a cloth keeps its own thickness from itself where its faces do not join", (): void => {
  const layers = (gap: number) => {
    const [low, high] = [square(0.1, 0.01), square(0.1, 0.01 + gap)];
    return {
      positions: Float64Array.of(...low.positions, ...high.positions),
      indices: [...low.indices, ...high.indices.map((point) => point + 4)],
    };
  };
  assert.ok(clears(layers(0.0011)));
  assert.ok(!clears(layers(0.0006)));
});

test("an open obstacle with clearance wider than cloth thickness still blocks a cloth lying on the original surface", (): void => {
  const prepared = prepareGarmentClearance({
    support: {
      wearer: { positions: Float64Array.of(0, 0, 1, 1, 0, 1, 0, 1, 1), indices: [0, 1, 2], joints: {} },
      fabric,
      clearance: 0.00625,
    },
    under: [],
    indices: [0, 1, 2],
    count: 3,
  });
  assert.ok(prepared.success);
  // Cloth coincident with the original open triangle at z = 1 (and inside the clearance band at z = 1.003) must fail clearance.
  assert.ok(prepared.value(Float64Array.of(0.1, 0.1, 1, 0.5, 0.1, 1, 0.1, 0.5, 1)) !== null);
  assert.ok(prepared.value(Float64Array.of(0.1, 0.1, 1.003, 0.5, 0.1, 1.003, 0.1, 0.5, 1.003)) !== null);
  // Cloth strictly outside clearance + half-thickness at z = 1.01 must pass.
  assert.equal(prepared.value(Float64Array.of(0.1, 0.1, 1.01, 0.5, 0.1, 1.01, 0.1, 0.5, 1.01)), null);
});
