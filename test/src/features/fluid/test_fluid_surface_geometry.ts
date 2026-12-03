import { AutoMovieEngineFluid } from "@automovie/engine";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { fluidDomain } from "../internal/fluidFixtures";
import {
  namedFacts,
  nclose,
  throwsError,
  vclose,
} from "../internal/predicates";

/**
 * Construct the original offset pool from borrowed bed/depth/solid fields,
 * allocating a dry-obstacle mask only when omitted; the owning entry derives
 * expected mesh data from this authored grid.
 */
function pool(props: {
  columns: number;
  rows: number;
  bed: number[];
  depth: number[];
  solid?: boolean[];
}): IAutoMovieFluidDomain {
  return fluidDomain({
    id: "reflecting-pool",
    grid: {
      columns: props.columns,
      rows: props.rows,
      cellX: 0.5,
      cellZ: 0.5,
      origin: { x: 2, y: 1, z: -3 },
    },
    solver: {
      fixedStepDuration: 0.015625,
      gravity: 8,
      drag: 0,
      dryDepth: 0,
      referenceDepth: 1,
      maxSteps: 5_000,
    },
    bed: props.bed,
    depth: props.depth,
    solid:
      props.solid ?? new Array<boolean>(props.columns * props.rows).fill(false),
  });
}

/**
 * Read one component of a dense output attribute; the owning test supplies the
 * independently expected stride and component offset.
 */
function at(
  values: number[],
  index: number,
  stride: number,
  offset: number,
): number {
  return values[index * stride + offset];
}

/**
 * Derive CPU surface records from authored grid, bed and solid cells together
 * with solved depth and face velocities. Check heights, bounds, normals,
 * wet/dry triangulation and cell-centred flow against those inputs.
 *
 * These assertions observe CPU mesh data. They do not execute renderer
 * adoption, camera visibility, native upload or GPU projection.
 *
 * Scenarios:
 *
 * 1. A still flat pool: one vertex per cell at `origin.y + bed + depth`, every
 *    normal within `1e-6` of `(0, 1, 0)`, dense UVs and zero flows in cell order,
 *    `6·(C−1)·(R−1)` indices, and bounds equal to the hand-computed corner cell
 *    centres.
 * 2. A surface tilted 0.5 vertically per metre horizontally has normals equal to
 *    the hand-computed `normalize(−0.5, 1, 0)`, at an interior vertex and at
 *    the lattice edge where the central difference degenerates to a one-sided
 *    one.
 * 3. A drained basin has no triangle indices and `null` bounds while retaining its
 *    cell vertices.
 * 4. A one-cell domain has no quad to draw and no slope to measure, so its single
 *    normal is up within `1e-6` and its UV is `(0, 0)` within `1e-6`.
 * 5. One interior pier removes its four neighboring quads, in which it occupies
 *    each local corner position; no remaining index names the solid cell.
 * 6. The per-vertex flow equals the average of the four face velocities around the
 *    cell, taken from a genuinely moving state.
 * 7. Direct and prepared readers accept their own states and refuse a state
 *    solved from a different domain.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Lowers selected CPU fluid states into mesh data and observes complete cell-ordered vertex attributes, indices, wet and solid quad decisions, bounds and domain-id refusal.
 * @evidence contracts/development/testing.md#independent-expectations Authored origin, bed, depth and grid spacing determine the vertex positions, bounds and index counts. Dividing each grid-axis index by three fixes the flat pool's UVs at Number precision. Geometric equations derive slope normals and face-averaged velocity.
 * @evidence contracts/development/common.md#meaningful-documentation Flat and sloped water exercise the surface geometry, and dry, single-cell and solid-hole fixtures exercise missing triangles. Flow attributes and a foreign-domain refusal check state pairing.
 */
export function test_fluid_surface_geometry(): void {
  const flat: ReturnType<typeof pool> = pool({
    columns: 4,
    rows: 4,
    bed: new Array<number>(16).fill(0),
    depth: new Array<number>(16).fill(0.5),
  });
  const still: ReturnType<typeof AutoMovieEngineFluid.fluidSurfaceGeometry> =
    AutoMovieEngineFluid.fluidSurfaceGeometry({
      domain: flat,
      state: AutoMovieEngineFluid.simulateFluidDomain(flat, 0),
    });
  TestValidator.predicate(
    "a still flat pool restates the authored grid and depth",
    (): boolean => {
      const { positions, normals, uvs, indices }: typeof still.mesh = still.mesh;
      return (
        positions.length === 16 * 3 &&
        normals !== null &&
        normals.length === 16 * 3 &&
        uvs !== null &&
        uvs.length === 16 * 2 &&
        still.flow.length === 16 * 2 &&
        Array.from({ length: 16 }, (_: unknown, cell: number): boolean => {
          const row: number = Math.floor(cell / 4);
          const column: number = cell % 4;
          return (
            vclose(
              {
                x: at(positions, cell, 3, 0),
                y: at(positions, cell, 3, 1),
                z: at(positions, cell, 3, 2),
              },
              { x: 2.25 + column * 0.5, y: 1.5, z: -2.75 + row * 0.5 },
            ) &&
            vclose(
              {
                x: at(normals, cell, 3, 0),
                y: at(normals, cell, 3, 1),
                z: at(normals, cell, 3, 2),
              },
              { x: 0, y: 1, z: 0 },
            ) &&
            nclose(at(uvs, cell, 2, 0), column / 3, 0) &&
            nclose(at(uvs, cell, 2, 1), row / 3, 0) &&
            nclose(at(still.flow, cell, 2, 0), 0, 0) &&
            nclose(at(still.flow, cell, 2, 1), 0, 0)
          );
        }).every(Boolean) &&
        (indices ?? []).length === 6 * 3 * 3 &&
        still.bounds !== null &&
        vclose(still.bounds.min, { x: 2.25, y: 1.5, z: -2.75 }) &&
        vclose(still.bounds.max, { x: 3.75, y: 1.5, z: -1.25 }) &&
        still.step === 0 &&
        still.domain === "reflecting-pool"
      );
    },
  );

  const tiltedBed: number[] = Array.from(
    { length: 9 },
    (_: unknown, k: number): number => (k % 3) * 0.25,
  );
  const tilted: ReturnType<typeof pool> = pool({
    columns: 3,
    rows: 3,
    bed: tiltedBed,
    depth: new Array<number>(9).fill(0.5),
  });
  const slope: ReturnType<typeof AutoMovieEngineFluid.fluidSurfaceGeometry> =
    AutoMovieEngineFluid.fluidSurfaceGeometry({
      domain: tilted,
      state: AutoMovieEngineFluid.simulateFluidDomain(tilted, 0),
    });
  const expected: IAutoMovieVector3 = {
    x: -0.5 / Math.sqrt(1.25),
    y: 1 / Math.sqrt(1.25),
    z: 0,
  };
  TestValidator.predicate(
    "a tilted surface carries the hand-computed normal",
    (): boolean =>
      vclose(
        {
          x: at(slope.mesh.normals ?? [], 4, 3, 0),
          y: at(slope.mesh.normals ?? [], 4, 3, 1),
          z: at(slope.mesh.normals ?? [], 4, 3, 2),
        },
        expected,
      ) &&
      vclose(
        {
          x: at(slope.mesh.normals ?? [], 3, 3, 0),
          y: at(slope.mesh.normals ?? [], 3, 3, 1),
          z: at(slope.mesh.normals ?? [], 3, 3, 2),
        },
        expected,
      ),
  );

  const drained: ReturnType<typeof pool> = pool({
    columns: 4,
    rows: 4,
    bed: new Array<number>(16).fill(0),
    depth: new Array<number>(16).fill(0),
  });
  const nothing: ReturnType<typeof AutoMovieEngineFluid.fluidSurfaceGeometry> =
    AutoMovieEngineFluid.fluidSurfaceGeometry({
      domain: drained,
      state: AutoMovieEngineFluid.simulateFluidDomain(drained, 0),
    });
  const single: ReturnType<typeof pool> = pool({
    columns: 1,
    rows: 1,
    bed: [0],
    depth: [0.5],
  });
  const alone: ReturnType<typeof AutoMovieEngineFluid.fluidSurfaceGeometry> =
    AutoMovieEngineFluid.fluidSurfaceGeometry({
      domain: single,
      state: AutoMovieEngineFluid.simulateFluidDomain(single, 0),
    });
  TestValidator.predicate(
    "a drained basin and a one-cell domain draw nothing",
    (): boolean =>
      (nothing.mesh.indices ?? []).length === 0 &&
      nothing.bounds === null &&
      nothing.mesh.positions.length === 48 &&
      (alone.mesh.indices ?? []).length === 0 &&
      alone.mesh.positions.length === 3 &&
      vclose(
        {
          x: (alone.mesh.normals ?? [])[0],
          y: (alone.mesh.normals ?? [])[1],
          z: (alone.mesh.normals ?? [])[2],
        },
        { x: 0, y: 1, z: 0 },
      ) &&
      nclose((alone.mesh.uvs ?? [])[0], 0) &&
      nclose((alone.mesh.uvs ?? [])[1], 0),
  );

  const solid: boolean[] = new Array<boolean>(16).fill(false);
  solid[5] = true;
  const depth: number[] = new Array<number>(16).fill(0.5);
  depth[5] = 0;
  const pier: ReturnType<typeof pool> = pool({
    columns: 4,
    rows: 4,
    bed: new Array<number>(16).fill(0),
    depth,
    solid,
  });
  const around: ReturnType<typeof AutoMovieEngineFluid.fluidSurfaceGeometry> =
    AutoMovieEngineFluid.fluidSurfaceGeometry({
      domain: pier,
      state: AutoMovieEngineFluid.simulateFluidDomain(pier, 0),
    });
  TestValidator.equals(
    "a pier removes exactly the quads that touch it",
    namedFacts([
      [
        "quadCount",
        (): boolean => (around.mesh.indices ?? []).length === 6 * 5,
      ],
      [
        "noPierVertex",
        (): boolean =>
          (around.mesh.indices ?? []).every(
            (index: number): boolean => index !== 5,
          ),
      ],
    ]),
    { quadCount: true, noPierVertex: true },
  );

  const moving: ReturnType<typeof pool> = pool({
    columns: 4,
    rows: 4,
    bed: new Array<number>(16).fill(0),
    depth: [
      0.5, 0.5, 0.25, 0.25, 0.5, 0.5, 0.25, 0.25, 0.5, 0.5, 0.25, 0.25, 0.5,
      0.5, 0.25, 0.25,
    ],
  });
  const state: ReturnType<typeof AutoMovieEngineFluid.simulateFluidDomain> =
    AutoMovieEngineFluid.simulateFluidDomain(moving, 20);
  const flowing: ReturnType<typeof AutoMovieEngineFluid.fluidSurfaceGeometry> =
    AutoMovieEngineFluid.fluidSurfaceGeometry({ domain: moving, state });
  TestValidator.predicate(
    "the per-vertex flow is the cell-centred face average",
    (): boolean =>
      Array.from({ length: 16 }, (_: unknown, cell: number): boolean => {
        const row: number = Math.floor(cell / 4);
        const column: number = cell % 4;
        const west: number = row * 5 + column;
        const south: number = row * 4 + column;
        return (
          nclose(
            flowing.flow[cell * 2],
            (state.velocityX[west] + state.velocityX[west + 1]) / 2,
            0,
          ) &&
          nclose(
            flowing.flow[cell * 2 + 1],
            (state.velocityZ[south] + state.velocityZ[south + 4]) / 2,
            0,
          )
        );
      }).every(Boolean) &&
      flowing.flow.some((value: number): boolean => value !== 0) &&
      flowing.step === 20,
  );

  const other: ReturnType<typeof fluidDomain> = fluidDomain({
    id: "other-pool",
  });
  const foreign: ReturnType<typeof AutoMovieEngineFluid.simulateFluidDomain> =
    AutoMovieEngineFluid.simulateFluidDomain(other, 0);
  const readMoving: ReturnType<
    typeof AutoMovieEngineFluid.prepareFluidSurfaceGeometry
  > = AutoMovieEngineFluid.prepareFluidSurfaceGeometry(moving);
  TestValidator.equals(
    "a surface is derived from its own domain's state or from none",
    namedFacts([
      [
        "foreignState",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof AutoMovieEngineFluid.fluidSurfaceGeometry> =>
              AutoMovieEngineFluid.fluidSurfaceGeometry({
                domain: moving,
                state: foreign,
              }),
            ["reflecting-pool", "other-pool"],
          ),
      ],
      [
        "foreignPreparedState",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof readMoving> => readMoving(foreign),
            ["reflecting-pool", "other-pool"],
          ),
      ],
      [
        "ownState",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof AutoMovieEngineFluid.fluidSurfaceGeometry> =>
              AutoMovieEngineFluid.fluidSurfaceGeometry({
                domain: moving,
                state: AutoMovieEngineFluid.simulateFluidDomain(moving, 0),
              }),
          ) === false,
      ],
      [
        "ownPreparedState",
        (): boolean => readMoving(state).step === 20,
      ],
    ]),
    {
      foreignState: true,
      foreignPreparedState: true,
      ownState: true,
      ownPreparedState: true,
    },
  );
}
