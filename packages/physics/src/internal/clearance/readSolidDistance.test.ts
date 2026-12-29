import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigSolid, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceSolid } from "./IClearanceSolid";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { gatherClearanceSolids } from "./gatherClearanceSolids";
import { readSolidDistance } from "./readSolidDistance";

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
