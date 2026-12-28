import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceSurface } from "./IClearanceSurface";
import { createClearanceReadout } from "./createClearanceReadout";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { gatherClearanceSolids } from "./gatherClearanceSolids";
import { readReliefDistance } from "./readReliefDistance";

const UNTURNED = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as const;

test("a solid that sinks below the walls of a ground lengthens them no more often than its depth doubles", () => {
  // A ground of 2 m by 2 m that rises by 0.2 m. Its walls end about 2 m below its face.
  const ground: IAutoMovieRigSolid = {
    kind: "terrain", id: "ground", material: "soil",
    ground: {
      kind: "ground", spaceId: "field", surfaceId: "field", key: "field",
      rule: { kind: "heightfield", originX: -1, originZ: -1, spacingX: 2, spacingZ: 2, columns: 2, rows: 2, samples: [0, 0.2, 0, 0.2] },
      boundary: [{ x: -1, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: -1, z: 1 }],
      holes: [],
    },
  };
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      { parent: -1, line: null, solids: [ground] },
      { parent: -1, line: null, solids: [{ kind: "box", id: "box", material: "wood", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: UNTURNED }] },
    ],
  });
  assert.ok(prepared.success, JSON.stringify(!prepared.success && prepared.errors));
  const [land] = gatherClearanceSolids(prepared.value, 0) as [IClearanceSurface];
  const [box] = gatherClearanceSolids(prepared.value, 1) as [IClearanceConvex];
  const shared = createClearanceWorkspace([box, land]);
  /** Depths of the lengthened walls below the walls of the ground itself, in the order in which they were built. */
  const walls: Map<Float64Array, number> = new Map();
  const read = (work: ReturnType<typeof createClearanceWorkspace>, depth: number): number => {
    const out = createClearanceReadout();
    // Beside the wall at x = 1, 0.3 m from it.
    const places: Float64Array = Float64Array.of(1.4, -depth, 0, 0, 0, 0, 1);
    assert.ok(readReliefDistance(box, 0, land, places, 1, work, out));
    return out.far;
  };
  for (let step: number = 0; step < 60; ++step) {
    const depth: number = step * 0.5;
    const distance: number = read(shared, depth);
    assert.ok(Math.abs(distance - 0.3) < 1e-9, `${distance} at ${depth} m`);
    // A wall that was lengthened for this depth alone tells the same, to the rounding of its triangles.
    assert.ok(Math.abs(distance - read(createClearanceWorkspace([box, land]), depth)) < 1e-14);
    const sunk: IClearanceSurface | undefined = shared.sunk.get(land.tree);
    if (sunk) walls.set(sunk.tree, land.floor! - sunk.floor!);
  }
  const built: readonly number[] = [...walls.values()];
  assert.ok(built.length > 1);
  built.slice(1).forEach((deep, at) => assert.ok(deep > 2 * built[at]!, `${deep} m after ${built[at]} m`));
});
