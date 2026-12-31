import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshSeparationOperations,
} from "@automovie/geometry";
import assert from "node:assert/strict";

import type { IAutoMovieGarmentSolver } from "@automovie/interface";
import { test, vi } from "vitest";

import { prepareGarmentGap } from "./prepareGarmentGap";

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

test.each([1, 2])("burial needs no extra distances for %i patches outside the enclosing box", (count): void => {
  const inner = box(1);
  const patch = sheet(0.2, () => 2);
  const indices = Array.from({ length: count }, (_, i) =>
    Array.from(patch.indices, (v) => v + i * patch.positions.length / 3)).flat();
  const positions = Array.from({ length: count }, (_, i) =>
    Array.from(patch.positions, (v, k) => k % 3 === 0 ? v + i * 0.4 : v)).flat();
  const roots = vi.spyOn(Math, "sqrt");
  try {
    const open = prepareGarmentGap({ inner, solid: false });
    const first = open({ positions, indices });
    const base = roots.mock.calls.length;
    const closed = prepareGarmentGap({ inner, solid: true });
    const next = closed({ positions, indices });
    const total = roots.mock.calls.length - base;
    assert.deepEqual(next, first);
    near(next.distance, 1);
    for (let i = 2; i < positions.length; i += 3) positions[i] = 0;
    near(closed({ positions, indices }).distance, -1);
    assert.ok(roots.mock.calls.length > total + base);
    assert.equal(total, base);
  } finally {
    roots.mockRestore();
  }
});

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
      const exact: boolean = Math.abs(depth + 0.25) < 1e-12 && Math.abs(height + 0.25) < 1e-12 &&
        Math.abs(at.x / scale) < 1e-12 && Math.abs(at.y / scale) < 1e-12;
      if (!exact) missed.push([scale, sign, depth, height, at.x / scale, at.y / scale]);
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

/** Every position and index must be snapshotted exactly once per supplied surface. */
function countedSurface(source: IAutoMovieGarmentSolver.ISurface) {
  const reads: number[] = [];
  function count(values: ArrayLike<number>): number[] {
    const result: number[] = [];
    for (let k = 0; k < values.length; ++k) {
      const i = reads.push(0) - 1;
      Object.defineProperty(result, k, {
        get() {
          ++reads[i]!;
          return values[k]!;
        },
      });
    }
    return result;
  }
  const surface = { positions: count(source.positions), indices: count(source.indices) };
  return {
    surface,
    expectCopies(copies: number): void {
      assert.deepEqual(reads, new Array<number>(reads.length).fill(copies));
    },
  };
}

test.each([8, 16])("Refit affected garment faces and prove topology reuse across poses at %i reads", (count) => {
  const inner = box(1);
  const read = prepareGarmentGap({ inner, solid: true });
  const patch = sheet(0.2, () => 0.5);
  const indices = Array.from(patch.indices);
  const thickness = { base: 0.002, faces: Array.from({ length: indices.length / 3 }, () => 0.002) };
  const tracked = countedSurface({ ...patch, indices });
  for (let i = 0; i < count; ++i) {
    if (i === 1 || i === 2) indices.reverse();
    const positions = Array.from(patch.positions, (v, k) => k % 3 === 2 ? v + i / 128 : v);
    const outer = { positions, indices, thickness };
    const cold = measureGarmentGap({ outer, inner, solid: true });
    near(cold.distance, -0.501 + i / 128);
    assert.deepEqual(read({ ...outer, indices: tracked.surface.indices }), cold);
    assert.deepEqual(read({ ...tracked.surface, thickness }), measureGarmentGap({
      outer: { ...patch, indices, thickness }, inner, solid: true,
    }));
  }
  // The first call reads only the tracked indices. Check a complete
  // snapshot too, where the query and the local half thickness share it.
  const same = countedSurface(patch);
  for (let i = 0; i < count; ++i) read({ ...same.surface, thickness });
  same.expectCopies(count);
});

test("one snapshot serves open, crossed and enclosed pieces in either order", (): void => {
  const crossing = {
    positions: [-0.2, 0, 1.05, 0.2, 0, 1.05, 0, 0, 0.95],
    indices: [0, 1, 2],
  };
  for (const side of [0.2, 0.4]) {
    for (const solid of [false, true]) {
      const inner = countedSurface(box(1));
      const read = prepareGarmentGap({ inner: inner.surface, solid });
      inner.expectCopies(1);
      const a = countedSurface(sheet(side, () => 2));
      const b = countedSurface(sheet(side, () => 3));
      a.expectCopies(0);
      b.expectCopies(0);
      const first = read(a.surface);
      near(first.distance, 1);
      near(read(b.surface).distance, 2);
      assert.deepEqual(read(a.surface), first);
      a.expectCopies(2);
      b.expectCopies(1);
      near(read(crossing).distance, -0.05);
      for (const z of [0.5, 0.75]) {
        const cloth = sheet(side, () => z);
        near(read(cloth).distance, solid ? z - 1 : 1 - z);
      }
      assert.deepEqual(read(a.surface), first);
      a.expectCopies(3);
      inner.expectCopies(1);
    }
    const plane = countedSurface(sheet(1, () => 0));
    const open = prepareGarmentGap({ inner: plane.surface, solid: true });
    for (const z of [0.1, -0.1, 0.1]) near(open(sheet(side, () => z)).distance, 0.1);
    plane.expectCopies(1);
  }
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

  // 4. Alternating burial and crossing keep the same snapshot and the same witnesses.
  const inner = countedSurface(b0);
  const crossingTri: IAutoMovieGarmentSolver.ISurface = {
    positions: [-0.1, 0, 1.05, 0.1, 0, 1.05, 0, 0, 0.95],
    indices: [0, 1, 2],
  };
  const reused = prepareGarmentGap({ inner: inner.surface, solid: true });
  const buried = reused(triAt09);
  near(buried.distance, -0.1);
  const crossed = reused(crossingTri);
  near(crossed.distance, -0.05);
  assert.deepEqual(reused(triAt09), buried);
  assert.deepEqual(reused(crossingTri), crossed);
  inner.expectCopies(1);
});

test("the deepest point at an open rim projects onto the slope, while an enclosed sheet faces the box lid", (): void => {
  const inner = sheet(0.6, () => 0);
  const outer = sheet(1, (x) => -0.1 * (x + 0.05));
  const read = prepareGarmentGap({ inner, solid: false });
  const rim = read(outer);
  // The lip at x = 0.3 projects orthogonally onto x + 10z = -0.05.
  near(rim.distance, -0.35 / Math.sqrt(101));
  near(rim.at.x, 0.3 - 0.35 / 101);
  near(rim.at.z, -3.5 / 101);
  const { prepareMeshGapSurface, locateMeshGap } = AutoMovieGeometryMeshSeparationOperations;
  const slope = prepareMeshGapSurface({
    positions: Array.from(outer.positions), indices: Array.from(outer.indices), normals: null, uvs: null, skin: null,
  }, "slope");
  // Independently project every vertex of the lower lip as a degenerate triangle.
  const projections = [];
  for (let i = 0; i < inner.positions.length; i += 3) {
    if (inner.positions[i]! < 0.29) continue;
    const point = [inner.positions[i]!, inner.positions[i + 1]!, 0];
    const spot = prepareMeshGapSurface({
      positions: [...point, ...point, ...point], indices: [0, 1, 2], normals: null, uvs: null, skin: null,
    }, "point");
    projections.push(locateMeshGap(spot, slope));
  }
  assert.ok(projections.some(({ distance, second }) => Object.is(-distance, rim.distance) &&
    Object.is(second[0], rim.at.x) && Object.is(second[1], rim.at.y) && Object.is(second[2], rim.at.z)));
  near(read(sheet(0.4, () => 0.2)).distance, 0.2);
  assert.deepEqual(read(outer), rim);

  const closed = prepareGarmentGap({ inner: box(1), solid: true });
  const cloth = sheet(0.4, () => 0.9);
  const buried = closed(cloth);
  near(buried.distance, -0.1);
  near(buried.at.z, 0.9);
  near(closed(sheet(0.4, () => 1)).distance, 0);
  assert.deepEqual(closed(cloth), buried);
});

/** A box x, y in [0, 1] and z in [-1, 1] with outward faces. */
function column(): IAutoMovieGarmentSolver.ISurface {
  const positions: number[] = [];
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [-1, 1]) positions.push(x, y, z);
  return {
    positions,
    indices: [
      0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1,
      2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3,
    ],
  };
}

/** Two triangles sharing a sewn diagonal whose copies start at the same places. */
function sewnSquare(): { positions: number[]; indices: number[] } {
  return {
    positions: [
      0, 0, 0.9, 2, 0, 0.9, 2, 2, 0.9,
      0, 0, 0.9, 2, 2, 0.9, 0, 2, 0.9,
    ],
    indices: [0, 1, 2, 3, 4, 5],
  };
}

test("a changed weld recomputes the cloth rim while index components are reused", (): void => {
  const inner = column();
  for (const incidence of [undefined, "indices"] as const) {
    const base = sewnSquare();
    const positions: number[] = [...base.positions];
    const indices: number[] = [...base.indices];
    const original: typeof Array.from = Array.from;
    let positionReads: number = 0;
    let indexReads: number = 0;
    const countedPositions: number[] = new Proxy(positions, {
      get(target, key, receiver): unknown {
        if (typeof key === "string" && /^\d+$/.test(key)) ++positionReads;
        return Reflect.get(target, key, receiver);
      },
    });
    const countedIndices: number[] = new Proxy(indices, {
      get(target, key, receiver): unknown {
        if (typeof key === "string" && /^\d+$/.test(key)) ++indexReads;
        return Reflect.get(target, key, receiver);
      },
    });
    const counted = (source: ArrayLike<unknown>, mapFn?: unknown, thisArg?: unknown): unknown[] => {
      const copy: unknown[] = original(source, mapFn as never, thisArg);
      if (source !== countedPositions && source !== countedIndices) return copy;
      const positionsSource: boolean = source === countedPositions;
      return new Proxy(copy, {
        get(values, key, receiver): unknown {
          if (typeof key === "string" && /^\d+$/.test(key)) {
            if (positionsSource) ++positionReads;
            else ++indexReads;
          }
          return Reflect.get(values, key, receiver);
        },
      });
    };
    const outer = (): IAutoMovieGarmentSolver.ISurface => ({
      positions: countedPositions,
      indices: countedIndices,
      ...(incidence ? { incidence } : {}),
    });
    const read = prepareGarmentGap({ inner, solid: true });
    const call = (measure: typeof read): { result: ReturnType<typeof read>; index: number; position: number } => {
      positionReads = 0;
      indexReads = 0;
      try {
        Array.from = counted as typeof Array.from;
        const result = measure(outer());
        return { result, index: indexReads, position: positionReads };
      } finally {
        Array.from = original;
      }
    };
    // Closed seam: the box top corner (1, 1, 1) is 0.1 m above the cloth at z = 0.9.
    const closed = call(read);
    const freshClosed = call(prepareGarmentGap({ inner: column(), solid: true }));
    // Move one copy of the seam so the exact-coordinate weld opens.
    positions[3 * 4] = 2.1;
    positions[3 * 4 + 1] = 2.1;
    const open = call(read);
    const freshOpen = call(prepareGarmentGap({ inner: column(), solid: true }));
    // Move it back so the weld closes again.
    positions[3 * 4] = 2;
    positions[3 * 4 + 1] = 2;
    const again = call(read);
    const freshAgain = call(prepareGarmentGap({ inner: column(), solid: true }));
    // A fresh preparation at each pose agrees with the cached one.
    assert.deepEqual(freshClosed.result, closed.result);
    assert.deepEqual(freshOpen.result, open.result);
    assert.deepEqual(freshAgain.result, again.result);
    assert.deepEqual(closed.result, again.result);
    if (incidence === undefined) {
      // The coordinate weld closes the seam, so only the outer rim exists and the top corner is counted.
      near(closed.result.distance, -0.1);
      // With the seam open the rim lies under the corner, which is then past the surface.
      near(open.result.distance, 0);
      // Index-based components and neighbours are kept: a later pose reads fewer indices than a fresh preparation.
      assert.ok(open.index < freshOpen.index, `cached ${open.index} vs fresh ${freshOpen.index}`);
      assert.equal(again.index, open.index);
    } else {
      // Explicit index incidence fixes the seam as two pieces: the diagonal is always a rim.
      near(closed.result.distance, 0);
      near(open.result.distance, 0);
      // The rim is cached too, so a later pose reads no more indices than the first check of the snapshot.
      assert.ok(open.index < freshOpen.index, `cached ${open.index} vs fresh ${freshOpen.index}`);
      assert.equal(again.index, open.index);
    }
  }
});
