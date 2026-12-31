import { AutoMovieGeometryGravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRegionReach } from "./IRegionReach";
import type { ISupportContact } from "./ISupportContact";
import { SUPPORT_RESOLUTION } from "./SUPPORT_RESOLUTION";
import { prepareSupportRegion } from "./prepareSupportRegion";
import { traceSupportRegion } from "./traceSupportRegion";

const MASS: number = 70;

/** Seven scattered bearings, whose steep cones leave some of them without a load. */
const SCATTERED: readonly ISupportContact[] = [
  {
    point: { x: 0.09304544450391339, y: 1.793303296805035, z: -0.22827996207786722 },
    normal: { x: -0.92364685913999, y: 0.21552664762454488, z: -0.3168986332639455 },
    friction: 0.09593022898581355, pull: 0,
  },
  {
    point: { x: 0.13255629857655438, y: 0.2501771777170604, z: -0.3487272098887373 },
    normal: { x: -0.48072280741386947, y: 0.875584461678018, z: 0.047512449948866574 },
    friction: 0.04260425457852159, pull: 0,
  },
  {
    point: { x: 0.235089070971631, y: 0.969089743201197, z: -0.0345029675096753 },
    normal: { x: -0.858233331444898, y: 0.03925803140427975, z: -0.5117561487341918 },
    friction: 0.5714842246712578, pull: 415.01604441367084,
  },
  {
    point: { x: -0.3298626918484749, y: 1.3960035645384359, z: -0.2559680825825632 },
    normal: { x: 0.4132759644269446, y: -0.39812085801726776, z: -0.8189644434519567 },
    friction: 0.36584598401833607, pull: 0,
  },
  {
    point: { x: -0.10662043635110391, y: 1.6498337917261914, z: 0.06348020749328664 },
    normal: { x: 0.43440620394231677, y: 0.8454775801902981, z: -0.31057834981206345 },
    friction: 0.8284380383921964, pull: 0,
  },
  {
    point: { x: 0.28040951200779973, y: 0.29510825699898796, z: 0.0853367990745868 },
    normal: { x: 0.32276641281868523, y: 0.8299278306251087, z: 0.45501828392940313 },
    friction: 0.7836339495999897, pull: 0,
  },
  {
    point: { x: 0.07206209542791453, y: 0.01881680172812976, z: -0.34708189072417184 },
    normal: { x: 0.016826632597956994, y: 0.9394987818702208, z: -0.3421387193811663 },
    friction: 0.601449315716256, pull: 0,
  },
];

test("both curved rims of an opening end with a proof", () => {
  const region = prepareSupportRegion({ contacts: SCATTERED, tolerance: 1e-4 })({
    x: MASS * 0.3471236181664856, y: MASS * (AutoMovieGeometryGravity.STANDARD + 0.004172514427533636), z: MASS * 0.4114439314750228,
  });
  assert.ok(region.success);
  assert.equal(region.open.length, 2);
  assert.ok(region.load >= 64 * MASS * AutoMovieGeometryGravity.STANDARD, String(region.load));
  // Each edge leaves the opening, so every place along it stays on the inside at last.
  for (const { normal } of region.edges)
    for (const way of region.open) assert.ok(normal.x * way.x + normal.z * way.z < 0);
});

test("regression guard B: active-side certification bounds oracle calls and skips re-checking converged sides", (): void => {
  const vertices: readonly (readonly [number, number])[] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [0.75, 0.75],
  ];
  const tolerance: number = 1e-6;
  const extent: number = 1;
  let searchCalls: number = 0;
  let swOpenReads: number = 0;
  const seenDirs: Set<string> = new Set();

  const traced = traceSupportRegion(
    (nx: number, nz: number): IRegionReach => {
      ++searchCalls;
      const key: string = `${nx},${nz}`;
      assert.equal(seenDirs.has(key), false, `duplicate search for ${key}`);
      seenDirs.add(key);
      let bestIdx: number = 0;
      let bestDot: number = -Infinity;
      for (let i: number = 0; i < vertices.length; ++i) {
        const [vx, vz] = vertices[i]!;
        const dot: number = nx * vx + nz * vz;
        if (dot > bestDot) {
          bestDot = dot;
          bestIdx = i;
        }
      }
      const [bx, bz] = vertices[bestIdx]!;
      const zeroVec = { x: 0, y: 0, z: 0 };
      const isSwNormal: boolean = nx < -0.5 && nz < -0.5;
      if (isSwNormal) {
        // Fresh proof object with counting getter on `open` to verify certified.has skips re-evaluation.
        return {
          value: bestDot,
          x: bx,
          z: bz,
          held: 1,
          excess: 0,
          moment: zeroVec,
          force: zeroVec,
          get open(): boolean {
            ++swOpenReads;
            return false;
          },
          loads: new Float64Array(0),
        };
      }
      return {
        value: bestDot,
        x: bx,
        z: bz,
        open: false,
        held: 1,
        excess: 0,
        moment: zeroVec,
        force: zeroVec,
        loads: new Float64Array(0),
      };
    },
    extent,
    tolerance,
  );

  assert.equal(traced.open.length, 0);
  assert.equal(traced.corners.length, 5);
  assert.equal(traced.sides.length, 5);
  assert.ok(searchCalls <= 10, `expected <= 10 support searches, got ${searchCalls}`);
  // Without certified.has skipping, SW side is re-checked on every refinement pass (5 reads vs <= 3 with skip).
  assert.ok(swOpenReads > 0 && swOpenReads <= 3, `expected 1..3 open reads on stable SW side, got ${swOpenReads}`);

  // Every emitted side must certify against the full vertex set and have finite proof within tolerance.
  for (const side of traced.sides) {
    assert.ok(Number.isFinite(side.offset) && Number.isFinite(side.proof.x) && Number.isFinite(side.proof.z));
    assert.equal(side.proof.open, false);
    const support: number = side.x * side.proof.x + side.z * side.proof.z;
    assert.ok(support - side.offset <= tolerance);
    for (const [vx, vz] of vertices)
      assert.ok(side.x * vx + side.z * vz - side.offset <= tolerance + 1e-12);
  }
});

test("regression guard B: captures shallow apex above tolerance but below SUPPORT_RESOLUTION * extent", (): void => {
  // Square [-1,1]^2 plus a shallow apex at (0, 1 + 5e-9), which exceeds tolerance=1e-9 but is below SUPPORT_RESOLUTION (~1.49e-8).
  const tolerance: number = 1e-9;
  const apexBump: number = 5e-9;
  assert.ok(apexBump > tolerance && apexBump < SUPPORT_RESOLUTION);
  const vertices: readonly (readonly [number, number])[] = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
    [0, 1 + apexBump],
  ];
  const traced = traceSupportRegion(
    (nx: number, nz: number): IRegionReach => {
      let best: readonly [number, number] = vertices[0]!;
      let bestDot: number = -Infinity;
      for (const v of vertices) {
        const dot: number = nx * v[0] + nz * v[1];
        if (dot > bestDot) {
          bestDot = dot;
          best = v;
        }
      }
      const zeroVec = { x: 0, y: 0, z: 0 };
      return {
        value: bestDot,
        x: best[0],
        z: best[1],
        open: false,
        held: 1,
        excess: 0,
        moment: zeroVec,
        force: zeroVec,
        loads: new Float64Array(0),
      };
    },
    1,
    tolerance,
  );

  assert.equal(traced.open.length, 0);
  assert.ok(traced.sides.length >= 5, `expected shallow apex to split top edge, got ${traced.sides.length} sides`);
  for (const side of traced.sides) {
    for (const [vx, vz] of vertices)
      assert.ok(
        side.x * vx + side.z * vz - side.offset <= tolerance + 1e-12,
        `side (${side.x},${side.z}) offset ${side.offset} violated by (${vx},${vz})`,
      );
  }
});

test("preserves closely clipped corners separated by 2^-27 when tolerance is 2^-32", (): void => {
  const clip: number = 2 ** -27;
  const tolerance: number = 2 ** -32;
  const vertices: readonly (readonly [number, number])[] = [
    [-1, -1],
    [1, -1],
    [1, 1 - clip],
    [1 - clip, 1],
    [-1, 1],
  ];
  const zeroVec = { x: 0, y: 0, z: 0 };
  const traced = traceSupportRegion(
    (nx: number, nz: number): IRegionReach => {
      let best: readonly [number, number] = vertices[0]!;
      let bestDot: number = -Infinity;
      for (const v of vertices) {
        const dot: number = nx * v[0] + nz * v[1];
        if (dot > bestDot) {
          bestDot = dot;
          best = v;
        }
      }
      return {
        value: bestDot,
        x: best[0],
        z: best[1],
        open: false,
        held: 1,
        excess: 0,
        moment: zeroVec,
        force: zeroVec,
        loads: new Float64Array(0),
      };
    },
    1,
    tolerance,
  );
  assert.equal(traced.open.length, 0);
  assert.equal(traced.sides.length, 5, `expected 5 sides, got ${traced.sides.length}`);
  assert.equal(traced.corners.length, 5, `expected 5 corners, got ${traced.corners.length}`);
  // Both clipped corners must appear in traced.corners.
  assert.ok(traced.corners.some((c) => c.x === 1 && c.z === 1 - clip));
  assert.ok(traced.corners.some((c) => c.x === 1 - clip && c.z === 1));
  for (const side of traced.sides) {
    assert.ok(Number.isFinite(side.offset) && !side.proof.open);
    for (const [vx, vz] of vertices)
      assert.ok(side.x * vx + side.z * vz - side.offset <= tolerance + 1e-15);
  }
});
