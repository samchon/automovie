import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidSpray,
} from "@automovie/interface";

import { AutoMoviePhysicsFluid } from "../../physics/AutoMoviePhysicsFluid";

function spray(id: string, lifetime: number): IAutoMovieFluidSpray {
  return {
    id,
    column: 0,
    row: 0,
    rate: 4,
    lifetime,
    speed: 1,
    direction: { x: 0, y: 1, z: 0 },
    spread: 0,
    size: 0.01,
    seed: 1,
  };
}

/** A 3 x 2 lattice of unit cells, 50 steps of 0.1 s at g = 10, H = 0.1. */
function pond(sprays: IAutoMovieFluidSpray[]): IAutoMovieFluidDomain {
  return {
    version: 1,
    id: "pond",
    units: "meter",
    grid: { columns: 3, rows: 2, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
    solver: {
      fixedStepDuration: 0.1,
      gravity: 10,
      drag: 0,
      dryDepth: 0,
      referenceDepth: 0.1,
      maxSteps: 50,
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed: new Array<number>(6).fill(0),
    depth: new Array<number>(6).fill(0),
    solid: new Array<boolean>(6).fill(false),
    sources: [],
    drains: [],
    sprays,
  };
}

test("counts cells, both face families, payload bytes and worst-case updates", () => {
  // Faces: (3 + 1) * 2 x faces and 3 * (2 + 1) z faces. Drops: 4 * 2.5 and 4 * 1.2, rounded up.
  const { courant, ...counts } = AutoMoviePhysicsFluid.domainBudget(pond([spray("a", 2.5), spray("b", 1.2)]));
  assert.deepEqual(counts, {
    domain: "pond",
    cells: 6,
    faces: 17,
    stateBytes: 8 * 23,
    maxSteps: 50,
    worstCaseCellUpdates: 300,
    sprayParticleCap: 15,
  });
  assert.ok(Math.abs(courant - 0.1 * Math.SQRT2) <= 1e-15, `courant ${courant}`);
});

test("counts no drops without emitters", () => {
  assert.equal(AutoMoviePhysicsFluid.domainBudget(pond([])).sprayParticleCap, 0);
});
