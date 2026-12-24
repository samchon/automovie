import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
  IAutoMovieConvexSpaceCell,
  IAutoMovieFluidDomain,
} from "@automovie/interface";

import { strayCell } from "./strayCell";

/** The box x in [x0, x1], y in [0, 1], z in [0, 2] as one half-space cell. */
function room(id: string, parent: string | null, x0: number, x1: number): IAutoMovieBuiltSpace {
  return {
    id,
    kind: "room",
    parent,
    cells: [
      {
        id,
        planes: [
          { normal: { x: 1, y: 0, z: 0 }, offset: x1 },
          { normal: { x: -1, y: 0, z: 0 }, offset: -x0 },
          { normal: { x: 0, y: 1, z: 0 }, offset: 1 },
          { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
          { normal: { x: 0, y: 0, z: 1 }, offset: 2 },
          { normal: { x: 0, y: 0, z: -1 }, offset: 0 },
        ],
      },
    ],
  };
}

/** A basin [0, 2] with a niche [2, 3] inside it and an unrelated yard [3, 4]. */
const house: IAutoMovieBuiltEnvironment = {
  version: 1,
  id: "house",
  units: "meter",
  buildings: [],
  models: [],
  modelReferences: [],
  elements: [],
  spaces: [room("basin", null, 0, 2), room("niche", "basin", 2, 3), room("yard", null, 3, 4)],
  boundaries: [],
  openings: [],
  connectors: [],
  surfaces: [],
  walkable: [],
};

/** Columns of unit cells from x = 0 in one 2 m row, over the given bed. */
function lattice(bed: number[]): IAutoMovieFluidDomain {
  return {
    version: 1,
    id: "pool",
    units: "meter",
    grid: { columns: bed.length, rows: 1, cellX: 1, cellZ: 2, origin: { x: 0, y: 0, z: 0 } },
    solver: {
      fixedStepDuration: 0.1,
      gravity: 10,
      drag: 0,
      dryDepth: 0,
      referenceDepth: 1,
      maxSteps: 10,
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed,
    depth: bed.map(() => 0),
    solid: bed.map(() => false),
    sources: [],
    drains: [],
    emitters: [],
  };
}

test("accepts every bed centre inside the basin or a descendant", () => {
  // Centres at x = 0.5, 1.5, 2.5; the third stands in the niche.
  assert.equal(strayCell({ environment: house, space: "basin", domain: lattice([0, 0, 0]) }), null);
});

test("binds the basin once per scan and skips unused descendants", (): void => {
  const basin: IAutoMovieBuiltSpace = room("basin", null, 0, 64);
  const niche: IAutoMovieBuiltSpace = room("niche", "basin", 64, 65);
  const environment: IAutoMovieBuiltEnvironment = { ...house, spaces: [basin, niche] };
  const domain: IAutoMovieFluidDomain = lattice(new Array<number>(64).fill(0));
  let reads: number = 0;
  for (const space of environment.spaces) {
    const cell: IAutoMovieConvexSpaceCell = space.cells[0]!;
    space.cells[0] = {
      id: cell.id,
      get planes(): IAutoMovieConvexSpaceCell["planes"] {
        ++reads;
        return cell.planes;
      },
    };
  }
  assert.equal(strayCell({ environment, space: basin.id, domain }), null);
  assert.equal(reads, 1);
  basin.cells[0]!.planes[0]!.offset = 62;
  reads = 0;
  assert.deepEqual(strayCell({ environment, space: basin.id, domain }), {
    x: 62.5, y: 0, z: 1,
  });
  assert.equal(reads, 2);
});

test("returns the first bed centre outside the subtree in row-major order", () => {
  assert.deepEqual(
    strayCell({ environment: house, space: "basin", domain: lattice([0, 0, 0, 0]) }),
    { x: 3.5, y: 0, z: 1 },
  );
  assert.deepEqual(
    strayCell({ environment: house, space: "niche", domain: lattice([0]) }),
    { x: 0.5, y: 0, z: 1 },
  );
});

test("measures the authored bed height, not the fluid", () => {
  assert.deepEqual(
    strayCell({ environment: house, space: "basin", domain: lattice([0, 2]) }),
    { x: 1.5, y: 2, z: 1 },
  );
});
