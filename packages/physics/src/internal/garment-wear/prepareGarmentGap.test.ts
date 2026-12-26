import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryMeshSeparationOperations,
} from "@automovie/geometry";
import assert from "node:assert/strict";

import type { IAutoMovieGarmentSolver } from "@automovie/interface";
import { test } from "vitest";

import type { IGarmentGapFactories } from "./IGarmentGapFactories";
import { prepareGarmentGap } from "./prepareGarmentGap";
import { prepareGarmentGapWith } from "./prepareGarmentGapWith";

function measureGarmentGap({ outer, inner, solid }: {
  outer: IAutoMovieGarmentSolver.ISurface; inner: IAutoMovieGarmentSolver.ISurface; solid: boolean;
}): ReturnType<ReturnType<typeof prepareGarmentGap>> {
  return prepareGarmentGap({ inner, solid })(outer);
}

/** A square sheet of `side` metres in cells of 0.1 m, facing +Z, at the height `z` gives. */
function sheet(side: number, z: (x: number, y: number) => number): IAutoMovieGarmentSolver.ISurface {
  const cells: number = Math.round(side / 0.1);
  const [positions, indices]: [number[], number[]] = [[], []];
  for (let i: number = 0; i <= cells; ++i) for (let k: number = 0; k <= cells; ++k) {
    const [x, y] = [i * 0.1 - side / 2, k * 0.1 - side / 2];
    positions.push(x, y, z(x, y));
    if (i === cells || k === cells) continue;
    const a: number = i * (cells + 1) + k;
    const b: number = a + cells + 1;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return { positions, indices };
}
/** A box about the origin with outward faces. */
function box(half: number): IAutoMovieGarmentSolver.ISurface {
  const positions: number[] = [];
  for (const x of [-half, half]) for (const y of [-half, half]) for (const z of [-half, half]) positions.push(x, y, z);
  return { positions, indices: [
    0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1,
    2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3,
  ] };
}
const near = (a: number, b: number): void => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const dip = (depth: number) => (x: number, y: number): number => AutoMovieGeometryMath.hypot(x, y) < 0.05 ? 0.02 - depth : 0.02;

test("indexed shells touching at an edge or a corner keep the burial sign of each volume", (): void => {
  const cube = box(1);
  for (const dz of [2, 0]) {
    const shift = (v: number, i: number): number => v + (i % 3 === 2 ? dz : 2);
    const inner: IAutoMovieGarmentSolver.ISurface = {
      positions: [...Array.from(cube.positions), ...Array.from(cube.positions, shift)],
      indices: [...Array.from(cube.indices), ...Array.from(cube.indices, (i) => i + 8)],
      incidence: "indices",
    };
    const measure = prepareGarmentGap({ inner, solid: true });
    const patch = sheet(0.2, () => 0);
    const moved = { ...patch, positions: Array.from(patch.positions, shift) };
    for (const cloth of [patch, moved, patch]) near(measure(cloth).distance, -1);
    assert.ok(measure({ ...patch, positions: moved.positions.map(shift) }).distance > 0);
  }
});

test("the least surface gap follows both face thicknesses and their original ordinals", (): void => {
  const failures: number[][] = [];
  for (const step of [1 / 1024, 1 / 32])
    for (const reverse of [false, true]) {
      const left = [0, 1, 2];
      const right = [3, 4, 5];
      const indices = reverse ? [...right, ...left] : [...left, ...right];
      const lower = { positions: [-2, 0, 0, -1, 0, 0, -2, 1, 0, 1, 0, 0, 2, 0, 0, 1, 1, 0], indices };
      const cloth = {
        positions: lower.positions.map((v, i) => i % 3 === 2 ? (i < 9 ? 5 : 7) * step : v),
        indices,
      };
      const raw = measureGarmentGap({ inner: lower, outer: cloth, solid: false });
      near(raw.distance / step, 5);
      assert.ok(raw.at.x < 0);
      for (const [below, above, expected] of [[true, false, 2], [false, true, 2], [true, true, -3]] as const) {
        const faces = Float64Array.from(reverse ? [10, 2] : [2, 10], (v) => v * step);
        const thick = { ...lower, thickness: { base: 2 * step, faces } };
        const outer = { ...cloth, thickness: { base: 2 * step, faces: faces.slice() } };
        const read = prepareGarmentGap({ inner: below ? thick : lower, solid: false });
        // An edit to the source must not change a reader prepared above.
        faces.fill(2 * step);
        const gap = read(above ? outer : cloth);
        read(cloth);
        assert.deepEqual(read(above ? outer : cloth), gap);
        if (Math.abs(gap.distance / step - expected) > 1e-12 || gap.at.x < 1 ||
          Math.abs(gap.at.z / step - 7) > 1e-12)
          failures.push([step, Number(reverse), Number(below), Number(above), gap.distance / step, gap.at.x]);
      }
    }
  assert.deepEqual(failures, []);
});

test("keeps the uniform half thickness when only the facing side varies", (): void => {
  const unit: number = 1 / 1024;
  const one = {
    positions: [-2, 0, 0, -1, 0, 0, -2, 1, 0, 1, 0, 0, 2, 0, 0, 1, 1, 0],
    indices: [0, 1, 2, 3, 4, 5],
    thickness: { base: 2 * unit, faces: [2 * unit, 6 * unit] },
  };
  const two = {
    ...one, thickness: { base: 2 * unit },
    positions: one.positions.map((v, i) => i % 3 === 2 ? (i < 9 ? 2 : 3) * unit : v),
  };
  for (const [inner, outer] of [[one, two], [two, one]] as const) {
    const gap = measureGarmentGap({ inner, outer, solid: false });
    assert.equal(gap.distance, -unit);
    assert.ok(gap.at.x >= 1);
  }
});

test("takes the facing half thicknesses off the signed burial and penetration depth", (): void => {
  const step: number = 1 / 1024;
  const buried = { ...sheet(0.4, () => 1 - 8 * step), thickness: { base: 2 * step } };
  const dipped = { ...sheet(0.6, dip(0.02 + 8 * step)), thickness: { base: 2 * step } };
  const lower = { ...sheet(1, () => 0), thickness: { base: 4 * step } };
  const inside = measureGarmentGap({ outer: buried, inner: box(1), solid: true });
  const cross = measureGarmentGap({ outer: dipped, inner: lower, solid: false });
  near(inside.at.z, 1 - 8 * step);
  near(cross.at.z, -8 * step);
  near(inside.distance / step, -9);
  near(cross.distance / step, -11);
});

test("measures each side of a piercing against the original contacting face", (): void => {
  const failures: number[][] = [];
  for (const scale of [1 / 1024, 1 / 64])
    for (const order of [true, false])
      for (const sign of [1, -1]) {
        // The probe crosses the right patch, which follows a remote
        // patch in one order and precedes it in the other. Both wind toward +Z.
        const indices = order ? [0, 1, 2, 3, 4, 5] : [3, 4, 5, 0, 1, 2];
        const probe = {
          positions: [0, 0, -8 * scale * sign, 0.125, 0, 8 * scale * sign, 0, 0.125, 8 * scale * sign],
          indices: [0, 1, 2],
        };
        const panel = {
          positions: [-5, -1, 0, -3, -1, 0, -4, 1, 0, -1, -1, 0, 1, -1, 0, 0, 1, 0],
          indices,
        };
        for (const [onProbe, onPanel, depth] of [[false, false, 8], [true, false, 9],
          [false, true, 10], [true, true, 11]] as const) {
          const tip = onProbe ? { ...probe, thickness: { base: 2 * scale } } : probe;
          const support = onPanel ? {
            ...panel, thickness: { base: scale, faces: Float64Array.from(order ? [12, 4] : [4, 12], (x) => scale * x) },
          } : panel;
          const result = measureGarmentGap({
            outer: sign > 0 ? tip : support,
            inner: sign > 0 ? support : tip,
            solid: false,
          });
          if (Math.abs(result.distance / scale + depth) > 1e-12 ||
            Math.abs(result.at.z / scale - (sign > 0 ? -8 : 0)) > 1e-12)
            failures.push([scale, Number(order), sign, depth, result.distance / scale, result.at.z / scale]);
        }
      }
  assert.deepEqual(failures, []);
});

test("a clear cloth has its least distance and where it is", (): void => {
  const { distance, at } = measureGarmentGap({
    outer: sheet(0.6, dip(0.015)), inner: sheet(1, () => 0), solid: false,
  });
  near(distance, 0.005);
  near(at.x, 0);
  near(at.y, 0);
  near(at.z, 0.005);
});

test("a cloth that dips through the surface is as deep as its lowest vertex", (): void => {
  const { distance, at } = measureGarmentGap({
    outer: sheet(0.6, dip(0.032)), inner: sheet(1, () => 0), solid: false,
  });
  near(distance, -0.012);
  near(at.z, -0.012);
});

test("a crossed layer retains its depth and witness when both surfaces change units", (): void => {
  const missed: number[][] = [];
  // The low corner lies a quarter unit behind the middle of the support.
  // Both sloping edges cross its interior. No rim or second layer intervenes.
  for (const scale of [1, 1e-60, 1e60])
    for (const sign of [1, -1]) {
      const triangle = (positions: number[]): IAutoMovieGarmentSolver.ISurface => ({
        positions: positions.map((x, i) => scale * (i % 3 === 2 ? sign * x : x)),
        indices: sign > 0 ? [0, 1, 2] : [0, 2, 1],
      });
      const inner = triangle([-1, -1, 0, 1, -1, 0, 0, 1, 0]);
      const outer = triangle([0, 0, -0.25, 0.125, 0, 0.25, 0, 0.125, 0.25]);
      const { distance, at } = measureGarmentGap({ inner, outer, solid: false });
      const depth: number = distance / scale;
      const height: number = sign * at.z / scale;
      if (!(Math.abs(depth + 0.25) < 1e-12 && Math.abs(height + 0.25) < 1e-12 &&
        Math.abs(at.x / scale) < 1e-12 && Math.abs(at.y / scale) < 1e-12))
        missed.push([scale, sign, depth, height, at.x / scale, at.y / scale]);
    }
  assert.deepEqual(missed, []);
});

test("a surface that pokes through a flat cloth is as deep as its peak", (): void => {
  const { distance, at } = measureGarmentGap({
    outer: sheet(0.6, () => 0), inner: sheet(1, (x, y) => AutoMovieGeometryMath.hypot(x, y) < 0.05 ? 0.01 : -0.01), solid: false,
  });
  near(distance, -0.01);
  near(at.z, 0);
});

test("a cloth that hangs on past the rim of a crossed layer counts only over that layer", (): void => {
  // The outer sheet slopes under the inner one and goes on for 0.2 m beyond its rim.
  const { distance } = measureGarmentGap({
    outer: sheet(1, (x) => -0.1 * (x + 0.05)), inner: sheet(0.6, () => 0), solid: false,
  });
  assert.ok(distance < -0.02 && distance > -0.036, `${distance}`);
});

test("a cloth buried in a body crosses nothing and is as deep as its deepest vertex", (): void => {
  const buried = sheet(0.4, () => 0.9);
  const inside = measureGarmentGap({ outer: buried, inner: box(1), solid: true });
  near(inside.distance, -0.1);
  // The same faces without a body behind them are only a surface at a distance.
  near(measureGarmentGap({ outer: buried, inner: box(1), solid: false }).distance, 0.1);
});

test("a surface whose faces include one without area is measured like any other", (): void => {
  const flat = sheet(1, () => 0);
  const inner = { positions: flat.positions, indices: [...Array.from(flat.indices), 0, 1, 1] };
  near(measureGarmentGap({ outer: sheet(0.6, dip(0.032)), inner, solid: false }).distance, -0.012);
});

test("edges that only graze each other lie at zero", (): void => {
  const outer = { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2] };
  const inner = { positions: [0.2, 0.2, -1, 0.2, 0.2, 1, -1, -1, 0], indices: [0, 1, 2] };
  const { distance, at } = measureGarmentGap({ outer, inner, solid: false });
  assert.ok(distance <= 0);
  near(at.z, 0);
});

test("an open surface marked solid encloses no body and measures a clear cloth's gap", (): void => {
  const openSkin: IAutoMovieGarmentSolver.ISurface = {
    positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
    indices: [0, 1, 2, 0, 2, 3],
  };
  const patch = (z: number): IAutoMovieGarmentSolver.ISurface => ({
    positions: [0.3, 0.1, z, 0.8, 0.1, z, 0.8, 0.6, z],
    indices: [0, 1, 2],
  });
  const measure = prepareGarmentGap({ inner: openSkin, solid: true });
  const front = measure(patch(0.01));
  near(front.distance, 0.01);
  near(front.at.z, 0.01);
  const back = measure(patch(-0.01));
  near(back.distance, 0.01);
  near(back.at.z, -0.01);
  // A cloth that crosses the open surface still reports its penetration depth below zero.
  const dipping = measureGarmentGap({
    outer: sheet(0.6, dip(0.032)),
    inner: sheet(1, () => 0),
    solid: true,
  });
  near(dipping.distance, -0.012);
  near(dipping.at.z, -0.012);
});

test("buried disconnected cloth ignores outside components and wins over shallow crossings", (): void => {
  const insideTri: readonly number[] = [-0.05, -0.05, 0.9, 0.05, -0.05, 0.9, 0, 0.05, 0.9];
  const outsideTri: readonly number[] = [-0.05, -0.05, 4, 0.05, -0.05, 4, 0, 0.05, 4];
  for (const [first, second] of [
    [insideTri, outsideTri],
    [outsideTri, insideTri],
  ] as const) {
    const { distance, at } = measureGarmentGap({
      inner: box(1),
      solid: true,
      outer: { positions: [...first, ...second], indices: [0, 1, 2, 3, 4, 5] },
    });
    near(distance, -0.1);
    near(at.z, 0.9);
  }
  // A shallow crossing (0.02 m deep) plus a separate fully buried triangle (0.1 m deep) must report -0.1.
  const crossingTri: readonly number[] = [-0.05, 0, 1.05, 0.05, 0, 1.05, 0, 0, 0.98];
  const mixed = measureGarmentGap({
    inner: box(1),
    solid: true,
    outer: { positions: [...crossingTri, ...insideTri], indices: [0, 1, 2, 3, 4, 5] },
  });
  near(mixed.distance, -0.1);
  near(mixed.at.z, 0.9);
});

test("exploded closed boxes weld exact coordinates, while open, doubled, and non-manifold surfaces enclose no volume", (): void => {
  const closed = box(1);
  const explodedPositions: number[] = [];
  const explodedIndices: number[] = [];
  for (let t: number = 0; t < closed.indices.length; ++t) {
    const v: number = closed.indices[t]!;
    explodedPositions.push(closed.positions[3 * v]!, closed.positions[3 * v + 1]!, closed.positions[3 * v + 2]!);
    explodedIndices.push(t);
  }
  const explodedBox: IAutoMovieGarmentSolver.ISurface = { positions: explodedPositions, indices: explodedIndices };
  const buried: IAutoMovieGarmentSolver.ISurface = sheet(0.4, () => 0.9);
  near(measureGarmentGap({ outer: buried, inner: explodedBox, solid: true }).distance, -0.1);
  near(measureGarmentGap({ outer: buried, inner: explodedBox, solid: false }).distance, 0.1);

  // Drop the opposite -Z face (triangles with all z = -1) from the exploded box so it is genuinely open.
  const openBoxIndices: number[] = [];
  for (let t: number = 0; t + 2 < explodedIndices.length; t += 3) {
    const z0: number = explodedPositions[3 * t + 2]!;
    const z1: number = explodedPositions[3 * (t + 1) + 2]!;
    const z2: number = explodedPositions[3 * (t + 2) + 2]!;
    if (z0 === -1 && z1 === -1 && z2 === -1) continue;
    openBoxIndices.push(t, t + 1, t + 2);
  }
  near(
    measureGarmentGap({ outer: buried, inner: { positions: explodedPositions, indices: openBoxIndices }, solid: true }).distance,
    0.1,
  );

  // Repeated-index degenerate triangle appended to closed box preserves enclosure.
  const boxWithRepeated: IAutoMovieGarmentSolver.ISurface = {
    positions: closed.positions,
    indices: [...Array.from(closed.indices), 0, 1, 1],
  };
  near(measureGarmentGap({ outer: buried, inner: boxWithRepeated, solid: true }).distance, -0.1);

  // Distinct-collinear stray triangle breaks manifold closure and must not crash or falsely enclose.
  const boxWithCollinear: IAutoMovieGarmentSolver.ISurface = {
    positions: [...Array.from(closed.positions), -1, -1, -1, 0, -1, -1, 1, -1, -1],
    indices: [...Array.from(closed.indices), 8, 9, 10],
  };
  near(measureGarmentGap({ outer: buried, inner: boxWithCollinear, solid: true }).distance, 0.1);

  // Doubled open planes (opposite-wound, same-wound, and single doubled triangle) enclose zero volume.
  const patch: IAutoMovieGarmentSolver.ISurface = {
    positions: [0.3, 0.1, 0.1, 0.8, 0.1, 0.1, 0.8, 0.6, 0.1],
    indices: [0, 1, 2],
  };
  const quadPositions: readonly number[] = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0];
  for (const invalidIndices of [
    [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2],
    [0, 1, 2, 0, 2, 3, 0, 1, 2, 0, 2, 3],
    [0, 1, 2, 0, 2, 1],
  ]) {
    const gap = measureGarmentGap({
      outer: patch,
      inner: { positions: quadPositions, indices: invalidIndices },
      solid: true,
    });
    near(gap.distance, 0.1);
  }
});

test("regression guard D: prepares crossing once, skips closed-distance on open/non-solid/crossing calls, and caches inner surface", (): void => {
  const counts = {
    crossingPrepare: 0,
    signedPrepare: 0,
    windingPrepare: 0,
    windingEval: 0,
    surfacePrepare: 0,
  };
  const factories: IGarmentGapFactories = {
    prepareCrossing: (mesh) => {
      ++counts.crossingPrepare;
      return AutoMovieGeometryMeshCrossingQuery.prepare(mesh);
    },
    prepareSurface: (mesh, label) => {
      ++counts.surfacePrepare;
      return AutoMovieGeometryMeshSeparationOperations.prepareMeshGapSurface(mesh, label);
    },
    createSignedMeshQuery: (mesh, options) => {
      ++counts.signedPrepare;
      return AutoMovieGeometryMeshInspectionOperations.createSignedMeshQuery(mesh, options);
    },
    createMeshWindingQuery: (mesh) => {
      ++counts.windingPrepare;
      const inner = AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery(mesh);
      return (point) => {
        ++counts.windingEval;
        return inner(point);
      };
    },
  };
  const reset = (): void => {
    counts.crossingPrepare = 0;
    counts.signedPrepare = 0;
    counts.windingPrepare = 0;
    counts.windingEval = 0;
    counts.surfacePrepare = 0;
  };

  // 1. Non-solid closed box: 1 crossing query, 0 closed-distance preparations.
  reset();
  const nonSolid = prepareGarmentGapWith({ inner: box(1), solid: false }, factories);
  near(nonSolid(sheet(0.4, () => 2)).distance, 1);
  assert.equal(counts.crossingPrepare, 1);
  assert.equal(counts.signedPrepare, 0);
  assert.equal(counts.windingPrepare, 0);

  // 2. Open surface with solid=true: 0 closed-distance preparations.
  reset();
  const open = prepareGarmentGapWith({ inner: sheet(1, () => 0), solid: true }, factories);
  near(open(sheet(0.4, () => 0.1)).distance, 0.1);
  assert.equal(counts.crossingPrepare, 1);
  assert.equal(counts.signedPrepare, 0);
  assert.equal(counts.windingPrepare, 0);

  // 3. Single-component crossing cloth on solid closed box: 0 closed-distance preparations.
  reset();
  const crossingOnly = prepareGarmentGapWith({ inner: box(1), solid: true }, factories);
  const dipper: IAutoMovieGarmentSolver.ISurface = {
    positions: [-0.2, 0, 1.05, 0.2, 0, 1.05, 0, 0, 0.95],
    indices: [0, 1, 2],
  };
  near(crossingOnly(dipper).distance, -0.05);
  assert.equal(counts.crossingPrepare, 1);
  assert.equal(counts.signedPrepare, 0);
  assert.equal(counts.windingPrepare, 0);

  // 4. Closed solid box with clear outer A -> B -> A: 1 signed + 1 winding prep total,
  // 0 winding evaluations on positive signed queries, and inner separation surface cached once (3 outer + 1 inner = 4).
  reset();
  const closedMeasure = prepareGarmentGapWith({ inner: box(1), solid: true }, factories);
  const outerA = sheet(0.2, () => 2);
  const outerB = sheet(0.2, () => 3);
  near(closedMeasure(outerA).distance, 1);
  near(closedMeasure(outerB).distance, 2);
  near(closedMeasure(outerA).distance, 1);
  assert.equal(counts.crossingPrepare, 1);
  assert.equal(counts.signedPrepare, 1);
  assert.equal(counts.windingPrepare, 1);
  assert.equal(counts.windingEval, 0);
  assert.equal(counts.surfacePrepare, 4);
});

test("keeps disconnected far-offset shells closed, snapshots inner buffer, preserves Float64 precision, and reuses inner surface on buried/crossing reads", (): void => {
  const b0 = box(1);
  const shiftedPos: number[] = Array.from(b0.positions, (v, idx) => (idx % 3 === 0 ? v + 100_000 : v));
  const vertCount: number = b0.positions.length / 3;
  const triAt09: IAutoMovieGarmentSolver.ISurface = {
    positions: [-0.05, -0.05, 0.9, 0.05, -0.05, 0.9, 0, 0.05, 0.9],
    indices: [0, 1, 2],
  };

  // 1. Two outward box(1) shells at x=0 and x=100000 in either order must stay closed and report -0.1.
  for (const [firstPos, secondPos] of [
    [Array.from(b0.positions), shiftedPos],
    [shiftedPos, Array.from(b0.positions)],
  ] as const) {
    const combined: IAutoMovieGarmentSolver.ISurface = {
      positions: [...firstPos, ...secondPos],
      indices: [...Array.from(b0.indices), ...Array.from(b0.indices, (i) => i + vertCount)],
    };
    const res = measureGarmentGap({ inner: combined, outer: triAt09, solid: true });
    near(res.distance, -0.1);
    near(res.at.z, 0.9);
  }

  // 2. Snapshot isolation: mutating caller inner.positions after prepareGap before first read does not affect buried query.
  const mutableInner: IAutoMovieGarmentSolver.ISurface = {
    positions: Float64Array.from(b0.positions),
    indices: Uint32Array.from(b0.indices),
  };
  const snapMeasure = prepareGarmentGap({ inner: mutableInner, solid: true });
  for (let i: number = 0; i < mutableInner.positions.length; i += 3)
    (mutableInner.positions as Float64Array)[i]! += 500;
  const snapRes = snapMeasure(triAt09);
  near(snapRes.distance, -0.1);
  near(snapRes.at.z, 0.9);

  // 3. Float64Array vs number[] precision: box top z = 1 + 2^-25, cloth entirely underneath at z = 1 + 2^-26.
  const eps25: number = 1 / 33_554_432;
  const eps26: number = 1 / 67_108_864;
  const topZ: number = 1 + eps25;
  const clothZ: number = 1 + eps26;
  const hiPositions: number[] = Array.from(b0.positions, (v, idx) => (idx % 3 === 2 && v > 0 ? topZ : v));
  const underCloth: IAutoMovieGarmentSolver.ISurface = {
    positions: [-0.05, -0.05, clothZ, 0.05, -0.05, clothZ, 0, 0.05, clothZ],
    indices: [0, 1, 2],
  };
  const resArr = measureGarmentGap({ inner: { positions: hiPositions, indices: b0.indices }, outer: underCloth, solid: true });
  const resF64 = measureGarmentGap({
    inner: { positions: Float64Array.from(hiPositions), indices: Uint32Array.from(b0.indices) },
    outer: { positions: Float64Array.from(underCloth.positions), indices: Uint32Array.from(underCloth.indices) },
    solid: true,
  });
  assert.ok(Math.abs(resArr.distance - -eps26) < 1e-12, `arr=${resArr.distance}`);
  assert.ok(Math.abs(resF64.distance - -eps26) < 1e-12, `f64=${resF64.distance}`);

  // 4. Repeated buried and crossing reads construct inner separation surface exactly once.
  let innerSurfaceBuilds: number = 0;
  const innerBox = box(1);
  const factories: IGarmentGapFactories = {
    prepareCrossing: (mesh) => AutoMovieGeometryMeshCrossingQuery.prepare(mesh),
    prepareSurface: (mesh, label) => {
      if (mesh.positions.length === innerBox.positions.length && mesh.indices!.length === innerBox.indices.length)
        ++innerSurfaceBuilds;
      return AutoMovieGeometryMeshSeparationOperations.prepareMeshGapSurface(mesh, label);
    },
    createSignedMeshQuery: AutoMovieGeometryMeshInspectionOperations.createSignedMeshQuery,
    createMeshWindingQuery: AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery,
  };
  const crossingTri: IAutoMovieGarmentSolver.ISurface = {
    positions: [-0.1, 0, 1.05, 0.1, 0, 1.05, 0, 0, 0.95],
    indices: [0, 1, 2],
  };
  const reused = prepareGarmentGapWith({ inner: innerBox, solid: true }, factories);
  near(reused(triAt09).distance, -0.1);
  near(reused(triAt09).distance, -0.1);
  near(reused(crossingTri).distance, -0.05);
  near(reused(crossingTri).distance, -0.05);
  assert.equal(innerSurfaceBuilds, 1, `expected inner surface to be built once, got ${innerSurfaceBuilds}`);
});

test("Rank #10: point-to-prepared-mesh probe causes zero one-triangle BVH builds and matches one-triangle locateMeshGap bit-for-bit", (): void => {
  let oneTriSurfaceBuilds: number = 0;
  let locatePointCalls: number = 0;
  const factories: IGarmentGapFactories = {
    prepareCrossing: (mesh) => AutoMovieGeometryMeshCrossingQuery.prepare(mesh),
    prepareSurface: (mesh, label) => {
      if (mesh.indices !== null && mesh.indices.length === 3 && mesh.positions.length === 9) {
        const p0x = mesh.positions[0];
        const p0y = mesh.positions[1];
        const p0z = mesh.positions[2];
        if (
          p0x === mesh.positions[3] &&
          p0y === mesh.positions[4] &&
          p0z === mesh.positions[5] &&
          p0x === mesh.positions[6] &&
          p0y === mesh.positions[7] &&
          p0z === mesh.positions[8]
        )
          ++oneTriSurfaceBuilds;
      }
      return AutoMovieGeometryMeshSeparationOperations.prepareMeshGapSurface(mesh, label);
    },
    createSignedMeshQuery: AutoMovieGeometryMeshInspectionOperations.createSignedMeshQuery,
    createMeshWindingQuery: AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery,
    locatePointGap: (point, surface, probe) => {
      ++locatePointCalls;
      return AutoMovieGeometryMeshSeparationOperations.locatePointMeshGap(point, surface, probe);
    },
  };

  // 1. Crossing sheet overhanging an open inner rim (tests both surface and rim reads).
  const innerRim = sheet(0.6, () => 0);
  const outerSlope = sheet(1.0, (x) => -0.1 * (x + 0.05));
  const measureRim = prepareGarmentGapWith({ inner: innerRim, solid: false }, factories);
  const resRim = measureRim(outerSlope);
  assert.equal(oneTriSurfaceBuilds, 0, "must perform zero one-triangle BVH builds");
  assert.ok(locatePointCalls >= 10, `expected repeated point-gap reads across visited vertices, got ${locatePointCalls}`);

  // Compare against cold one-triangle locateMeshGap on the exact same open-rim geometry.
  const coldFactories: IGarmentGapFactories = {
    ...factories,
    locatePointGap: (point, surface) => {
      const spot = AutoMovieGeometryMeshSeparationOperations.prepareMeshGapSurface(
        {
          positions: [
            point[0]!, point[1]!, point[2]!,
            point[0]!, point[1]!, point[2]!,
            point[0]!, point[1]!, point[2]!,
          ],
          indices: [0, 1, 2],
          normals: null,
          uvs: null,
          skin: null,
        },
        "cold-spot",
      );
      return AutoMovieGeometryMeshSeparationOperations.locateMeshGap(spot, surface);
    },
  };
  const coldRim = prepareGarmentGapWith({ inner: innerRim, solid: false }, coldFactories)(outerSlope);
  assert.equal(Object.is(resRim.distance, coldRim.distance), true);
  assert.equal(Object.is(resRim.at.x, coldRim.at.x), true);
  assert.equal(Object.is(resRim.at.y, coldRim.at.y), true);
  assert.equal(Object.is(resRim.at.z, coldRim.at.z), true);

  // 2. Buried sheet inside closed box (equidistant corners) and coplanar grazing triangles.
  oneTriSurfaceBuilds = 0;
  locatePointCalls = 0;
  const buriedSheet = sheet(0.4, () => 0.9);
  const closedBox = box(1);
  const fastBuried = prepareGarmentGapWith({ inner: closedBox, solid: true }, factories)(buriedSheet);
  const coldBuried = prepareGarmentGapWith({ inner: closedBox, solid: true }, coldFactories)(buriedSheet);
  assert.equal(oneTriSurfaceBuilds, 0);
  assert.equal(locatePointCalls, buriedSheet.positions.length / 3);
  assert.equal(Object.is(fastBuried.distance, coldBuried.distance), true);
  assert.equal(Object.is(fastBuried.at.x, coldBuried.at.x), true);
  assert.equal(Object.is(fastBuried.at.y, coldBuried.at.y), true);
  assert.equal(Object.is(fastBuried.at.z, coldBuried.at.z), true);
});
