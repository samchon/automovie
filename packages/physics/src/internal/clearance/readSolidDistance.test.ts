import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieRigSolid, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { IClearanceSolid } from "./IClearanceSolid";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { gatherClearanceSolids } from "./gatherClearanceSolids";
import { readSolidDistance } from "./readSolidDistance";
import { upperSum } from "./upperSum";

const HERE: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
/** Each solid lies beside the origin of its link, so that its ball does too. */
const ASIDE: IAutoMovieRigidTransform = { ...HERE, position: { x: 0.3, y: -0.2, z: 0.1 } };
const PLACED = { material: "wood", transform: ASIDE } as const;
const SOLIDS: readonly IAutoMovieRigSolid[] = [
  { ...PLACED, id: "box", kind: "box", halfExtents: { x: 0.1, y: 0.4, z: 0.2 } },
  { ...PLACED, id: "capsule", kind: "capsule", radius: 0.1, halfLength: 0.5 },
  { ...PLACED, id: "cylinder", kind: "cylinder", radius: 0.3, halfLength: 0.1 },
  {
    ...PLACED, id: "wedge", kind: "mesh", closed: true,
    positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1), indices: Uint32Array.of(0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3),
  },
];

function gather(solid: IAutoMovieRigSolid): IClearanceSolid {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links: [{ parent: -1, line: null, solids: [solid] }] });
  assert.ok(prepared.success, prepared.success ? "" : prepared.errors[0]!.reason);
  return gatherClearanceSolids(prepared.value, 0)[0]!;
}

test.each([8, 16])("keeps exact translated sphere readings and takes at most one integer root per diagonal in %i poses", (count): void => {
  const ball = gather({
    ...PLACED, transform: HERE, kind: "sphere", id: "ball", radius: 0.125,
  });
  const work = createClearanceWorkspace([ball]);
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1);
  // Each integer square root rounds its initial bit width up to
  // choose a Newton seed. Count that work on the caller's full path.
  const roots = vi.spyOn(Math, "ceil");
  try {
    for (let i: number = 0; i < count; ++i) {
      // The centre difference rounds to one. Subtracting both radii
      // makes the lost bit representable in the signed clearance.
      places[0] = -Number.EPSILON / 2;
      places[7] = 1;
      places[8] = 0;
      assert.ok(readSolidDistance("apart", ball, 0, ball, 7, places, Infinity, work));
      const exact: number = AutoMovieGeometryMath.adjacentFloat64(0.75, true);
      assert.equal(work.trial.near, exact);
      assert.equal(work.trial.far, exact);
      const reported: number = work.trial.distance;
      assert.ok(roots.mock.calls.length <= i);
      places[0] = 0;
      places[7] = 0.125;
      places[8] = i % 2 === 0 ? 0.125 : -0.125;
      assert.ok(readSolidDistance("apart", ball, 0, ball, 7, places, Infinity, work));
      // Exact clearance is (sqrt(2) - 2) / 8. Rounding sqrt(2) up
      // contributes less than one ulp at this negative clearance.
      const high: number = Math.SQRT2 / 8 - 0.25;
      assert.equal(work.trial.near, AutoMovieGeometryMath.adjacentFloat64(high, false));
      assert.equal(work.trial.far, high);
      assert.equal(work.trial.distance, work.trial.near);
      assert.ok(roots.mock.calls.length <= i + 1);
      assert.equal(reported, exact);
    }
  } finally {
    roots.mockRestore();
  }
});

test("rounds halfway sphere gaps to the even endpoint on either side", (): void => {
  // The centres are exactly five apart. A half step at 4.5 is 2^-51.
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 3, 4, 0, 0, 0, 0, 1);
  const a = gather({ ...PLACED, transform: HERE, id: "a", kind: "sphere", radius: 0.25 });
  const half: number = 2 * Number.EPSILON;
  for (const offset of [1, 3]) {
    const b = gather({
      ...PLACED, transform: HERE, id: "b", kind: "sphere", radius: 0.25 + offset * half,
    });
    const work = createClearanceWorkspace([a, b]);
    assert.ok(readSolidDistance("apart", a, 0, b, 7, places, Infinity, work));
    assert.equal(work.trial.near, 4.5 - (offset + 1) * half);
    assert.equal(work.trial.far, 4.5 - (offset - 1) * half);
    assert.equal(work.trial.distance, offset === 1 ? 4.5 : 4.5 - 4 * half);
  }
});

for (const [name, radius, ax, by, sign] of [
  ["overlapping diagonal", Math.SQRT2 / 2, 0, 1, -1],
  ["separated diagonal", 0.7071067811865475, 0, 1, 1],
  ["translated diagonal", 0.5, Number.EPSILON / 4, Number.EPSILON, -1],
  ["axial contact", 0.5, 0, 0, 0],
] as const)
  test(`rounds the signed sphere gap once for the ${name} in readings and proofs`, (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: ["a", "b"].map((id): AutoMoviePhysicsClearancePreparing.ILink => ({
        parent: -1, line: null,
        solids: [{ kind: "sphere", id, radius, material: "wood", transform: HERE }],
      })),
    });
    assert.ok(prepared.success);
    const bodies = prepared.value;
    const a = gatherClearanceSolids(bodies, 0)[0]!;
    const b = gatherClearanceSolids(bodies, 1)[0]!;
    const work = createClearanceWorkspace([a, b]);
    const places = Float64Array.of(ax, 0, 0, 0, 0, 0, 1, 1, by, 0, 0, 0, 0, 1);
    const pairs: readonly AutoMoviePhysicsClearanceProof.IPair[] = [{ type: "apart", a: 0, b: 1, gap: 0 }];
    assert.ok(readSolidDistance("apart", a, 0, b, 7, places, Infinity, work));
    const { near, far, distance } = work.trial;

    // Compare twice the centre length with 4r + lo + hi by squaring.
    // All terms remain exact even when 1 - ax would round to one.
    function compare(lo: number, hi: number): number {
      const side = AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
        [4], [-8, ax], [4, ax, ax], [4, by, by],
        [-16, radius, radius], [-8, radius, lo], [-8, radius, hi],
        [-lo, lo], [-2, lo, hi], [-hi, hi],
      ]);
      assert.notEqual(side, undefined);
      return side!;
    }
    assert.equal(compare(0, 0), sign);
    assert.ok(compare(near, near) >= 0 && compare(far, far) <= 0);
    assert.equal(far, sign === 0 ? near : AutoMovieGeometryMath.adjacentFloat64(near, true));
    const expected: number = compare(near, far) > 0 ? far : near;
    const reading = AutoMoviePhysicsClearanceReading.read({ bodies, pairs, places });
    assert.ok(reading.success);
    const result = reading.value[0]!;
    assert.equal(result.exact, true);
    const proof = AutoMoviePhysicsClearanceProof.prove({
      bodies, pairs,
      domain: [{ from: 0, to: 0 }],
      slack: 1e-20, resolution: Float64Array.of(1e-4), until: "whole", most: 1,
      place: (_, out) => out.set(places),
      vary: (_, __, out) => { out.fill(0); },
    });
    assert.ok(proof.success);
    const answer = proof.value[0]!;
    assert.equal(answer.type, sign < 0 ? "below" : "clear");
    assert.equal(answer.least, near);
    if (sign < 0) {
      assert.equal(answer.spans[0]!.worst?.distance, far);
      assert.equal(answer.spans[0]!.worst?.at[0], 0);
    }
    assert.deepEqual([distance, result.distance], [expected, expected]);
    assert.equal(Math.sign(result.distance), sign);
    assert.ok(near <= result.distance && result.distance <= far);
  });

/** Both links, the second one turned and a distance away. */
function place(distance: number, turn: number): Float64Array {
  const { x, y, z, w } = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0.6, y: 0, z: 0.8 })(turn);
  return Float64Array.of(1, 2, 3, 0, 0, 0, 1, 1 + 0.48 * distance, 2 + 0.6 * distance, 3 + 0.64 * distance, x, y, z, w);
}

for (const [index, one] of SOLIDS.entries())
  for (const other of SOLIDS.slice(index))
    test(`a limit drops ${one.id} and ${other.id} only where a reading without a limit is not nearer`, (): void => {
      const [a, b] = [gather(one), gather(other)];
      const work = createClearanceWorkspace([a, b]);
      const met: Set<boolean> = new Set();
      for (const distance of [0, 0.4, 0.8, 1.2, 2, 5])
        for (const turn of [0, 50, 130, 200]) {
          const places: Float64Array = place(distance, turn);
          assert.ok(readSolidDistance("apart", a, 0, b, 7, places, Infinity, work));
          const { near } = work.trial;
          for (const within of [-0.05, 0.01, 0.3, 1.5]) {
            // Within rounding of the limit either answer holds.
            if (Math.abs(near - within) < 1e-9) continue;
            const nearer: boolean = readSolidDistance("apart", a, 0, b, 7, places, within, work);
            assert.equal(nearer, near < within, `${distance} m, ${turn} degrees, within ${within} m`);
            if (nearer) assert.ok(Math.abs(work.trial.near - near) < 1e-9);
            met.add(nearer);
          }
        }
      assert.equal(met.size, 2);
    });

test("a pair reads alike whatever it read before, and keeps whether its cores overlap", (): void => {
  const [a, b] = [gather(SOLIDS[0]!), gather(SOLIDS[2]!)];
  const work = createClearanceWorkspace([a, b]);
  const overlapped: boolean[] = [];
  for (const distance of [5, 0, 0.1, 5, 0]) {
    const places: Float64Array = place(distance, 50);
    const fresh = createClearanceWorkspace([a, b]);
    for (const one of [work, fresh]) assert.ok(readSolidDistance("apart", a, 0, b, 7, places, Infinity, one));
    assert.deepEqual(work.trial, fresh.trial);
    overlapped.push(work.overlaps.get(a)!.has(b));
  }
  assert.deepEqual(overlapped, [false, true, true, false, true]);
});

test.each([8, 16])("a retained core does not retain %i pose-local overlaps", (count): void => {
  const a: IClearanceSolid = gather(SOLIDS[0]!);
  const b: IClearanceSolid = gather(SOLIDS[0]!);
  const work = createClearanceWorkspace([a, b]);
  const places: Float64Array = place(0, 0);
  assert.ok(readSolidDistance("apart", a, 0, b, 7, places, Infinity, work));
  assert.ok(work.trial.near < 0);
  assert.ok(work.overlaps.get(a)!.has(b));
  for (let i: number = 0; i < count; ++i) {
    const temporary: IClearanceSolid = gather(SOLIDS[0]!);
    const fresh = createClearanceWorkspace([a, temporary]);
    for (const one of [work, fresh])
      assert.ok(readSolidDistance("apart", a, 0, temporary, 7, places, Infinity, one));
    assert.deepEqual(work.trial, fresh.trial);
    assert.ok(fresh.overlaps.get(a)!.has(temporary));
    assert.deepEqual([...work.overlaps.get(a)!], [b]);
  }
});

/** The faces of a cube whose corner `i` stands on the upper side of axis `k` where bit `k` is set. */
const CUBE_FACES = Uint32Array.of(
  0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4, 2, 6, 7, 2, 7, 3, 0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6,
);

test.each([
  ["box", "box"], ["box", "closed mesh"], ["closed mesh", "box"], ["closed mesh", "closed mesh"], ["open mesh", "box"],
] as const)("a proof of a %s and a turned %s allows for the rounding of their gap", (lower, upper): void => {
  const cube = (half: number, form: typeof lower | typeof upper): IAutoMovieRigSolid => form === "box"
    ? { ...PLACED, id: "cube", kind: "box", transform: HERE, halfExtents: { x: half, y: half, z: half } }
    : {
      ...PLACED, id: "cube", kind: "mesh", transform: HERE, closed: form === "closed mesh",
      positions: Float64Array.from({ length: 24 }, (_, i) => Math.floor(i / 3) >> i % 3 & 1 ? half : -half),
      // The open one keeps the two triangles of its upper face.
      indices: form === "closed mesh" ? CUBE_FACES : CUBE_FACES.slice(18, 24),
    };
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [cube(1, lower), cube(0.5, upper)].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
  });
  assert.ok(prepared.success);
  const bodies = prepared.value;
  // The lowest corner of the turned box stands over the upper face, so the
  // gap is t - |1 / 2 - s^2| - s c - 1. Every term lies on a 2^-120 grid.
  const fixed = (value: number): bigint => BigInt(value * 2 ** 60);
  const wide = (value: number): bigint => fixed(value) << 60n;
  let above = 0, below = 0;
  const wrong = { clear: 0, below: 0, blocked: 0, bound: 0, solid: 0 };
  const solids = [gatherClearanceSolids(bodies, 0)[0]!, gatherClearanceSolids(bodies, 1)[0]!] as const;
  const work = createClearanceWorkspace(solids);
  const ask = AutoMoviePhysicsClearanceProof.prepare()(bodies);
  for (let i = 1; i <= 64; ++i) {
    const s = AutoMovieGeometryMath.sin(i / 100), c = AutoMovieGeometryMath.cos(i / 100);
    const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 1.75, 0, 0, 0, s, c);
    const exact = wide(1.75) - ((1n << 119n) - fixed(s) * fixed(s)) - fixed(s) * fixed(c) - (1n << 120n);
    for (const [a, b] of [[0, 1], [1, 0]] as const) {
      const reading = AutoMoviePhysicsClearanceReading.read({ bodies, places, pairs: [{ type: "apart", a, b, gap: 0 }] });
      assert.ok(reading.success);
      const read = reading.value[0]!.distance;
      const prove = (gap: number, slide: number): AutoMoviePhysicsClearanceProof.IAnswer => {
        const proof = AutoMoviePhysicsClearanceProof.prove({
          bodies, pairs: [{ type: "apart", a, b, gap }], domain: [{ from: 0, to: 1 }],
          resolution: Float64Array.of(1), slack: 1e-20, most: 2, until: "whole",
          place: (_, out) => out.set(places), vary: (_, __, out) => { out.fill(0); out[3] = slide; },
        });
        assert.ok(proof.success);
        return proof.value[0]!;
      };
      // The slack of an opening leaves a breach of the wider gap to prove, whose witness answers for this one.
      const open = (gap: number): AutoMoviePhysicsClearanceProof.IOpeningPieces => AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask, pairs: [{ a, b }], domain: { from: 0, to: 1 }, gap, slacks: [1e-3], resolution: 1,
        place: (_, out) => out.set(places), vary: (_, __, out) => { out.fill(0); },
      });
      // A slide of twice this length can bring the boxes into each other.
      const over = AutoMovieGeometryMath.adjacentFloat64(read, false);
      if (wide(over) - exact > 1n << 60n) {
        ++above;
        if (prove(0, 2 * over).type === "clear") ++wrong.clear;
      }
      // The boxes keep this gap in the pose that was read.
      const kept = AutoMovieGeometryMath.adjacentFloat64(read, true);
      if (wide(kept) <= exact) {
        ++below;
        if (prove(kept, 1).type === "below") ++wrong.below;
        const safe = open(kept);
        if (safe.blocked.length > 0 || safe.points?.length) ++wrong.blocked;
      }
      const shut = open(read + 1e-9);
      assert.equal(shut.blocked.length, 1);
      if (wide(shut.blocked[0]!.gapUpperBound) < exact) ++wrong.bound;
      assert.ok(readSolidDistance("apart", solids[a], 7 * a, solids[b], 7 * b, places, read + 1e-9 + 1e-3, work));
      if (wide(upperSum(work.trial.far, work.trial.over)) < exact) ++wrong.solid;
      // Beyond the rounding, a short slide leaves no doubt either way.
      assert.equal(prove(read - 1e-9, 1e-12).type, "clear");
      assert.equal(prove(read + 1e-9, 1e-12).type, "below");
    }
  }
  assert.deepEqual(wrong, { clear: 0, below: 0, blocked: 0, bound: 0, solid: 0 }, `${above} readings above and ${below} below`);
  // The faces of a mesh happen to be read from below in every one of these poses.
  assert.ok(below > 0 && (above > 0 || lower !== "box" || upper !== "box"), `${above} readings above and ${below} below`);
});

test("two solids whose balls lie further apart than the limit are not read, and nearer ones are", (): void => {
  const [a, b] = [gather(SOLIDS[0]!), gather(SOLIDS[1]!)];
  assert.ok(a.type === "convex" && b.type === "convex");
  let count: number = 0;
  const counted: IClearanceSolid = { ...a, corners: { ...a.corners, get disc(): typeof a.corners.disc {
    ++count;
    return a.corners.disc;
  } } };
  const work = createClearanceWorkspace([a, b]);
  const between: number = a.corners.reach + b.corners.reach;
  const [far, close]: readonly [Float64Array, Float64Array] = [place(between + 0.5, 0), place(between - 0.5, 0)];
  assert.equal(readSolidDistance("apart", counted, 0, b, 7, far, 0.4, work), false);
  assert.equal(count, 0);
  readSolidDistance("apart", counted, 0, b, 7, far, 0.6, work);
  assert.ok(count > 0);
  count = 0;
  readSolidDistance("apart", counted, 0, b, 7, close, 0.4, work);
  assert.ok(count > 0);
});
