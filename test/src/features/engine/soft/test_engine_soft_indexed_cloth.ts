import {
  AutoMovieEngineGeometry,
  AutoMovieEngineSoftBody,
} from "@automovie/engine";
import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyBudget,
  IAutoMovieSoftBodyState,
  IAutoMovieSoftBodySurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/predicates";

/**
 * An indexed particle surface keeps its material rims during a cloth solve.
 *
 * Scenarios:
 * 1. A single panel has three boundary cycles and an exactly static rest.
 * 2. Moving one physical particle yields a held load at the same index; a
 *    rewind repeats the integration and surface without changing the rims.
 * 3. A floor clips a uniformly falling panel at the plane after one step.
 * 4. An incorrectly sewn shared edge is reported during domain admission.
 */
export function test_engine_soft_indexed_cloth(): void {
  const domain: IAutoMovieIndexedSoftCloth = sewnPanel();
  TestValidator.predicate(
    "a three-rim panel is an admitted cloth domain",
    AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain }).success,
  );
  const budget: IAutoMovieSoftBodyBudget = AutoMovieEngineSoftBody.softBodyBudget(
    domain,
  );
  TestValidator.equals(
    "declared physical topology",
    {
      vertices: 24,
      faces: 26,
      edges: 51,
      hinges: 27,
    },
    {
      vertices: budget.particles,
      faces: budget.triangles,
      edges: budget.structural,
      hinges: budget.dihedral,
    },
  );

  const rest: IAutoMovieSoftBodyState = AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(
    1,
  );
  TestValidator.predicate("rest lengths and angles are inactive at rest", rest.positions.every(
    (coordinate: number, index: number): boolean => nclose(coordinate, domain.rest[index]!, 1e-12),
  ) && rest.velocities.every((coordinate: number): boolean => nclose(coordinate, 0, 1e-12)));

  const surface: ReturnType<typeof AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry> =
    AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry(domain);
  const before: IAutoMovieSoftBodySurface = surface(rest);
  const rims: readonly (readonly number[])[] | null | undefined =
    AutoMovieEngineGeometry.measureMeshPieces(
      before.mesh,
      true,
    )[0]?.boundaryCycles;
  TestValidator.equals(
    "outer rim and two inner physical rims",
    3,
    rims?.length,
  );
  const initial: IAutoMovieSoftBodyBoundarySample = {
    step: 0,
    anchors: [],
    capsules: [],
  };
  const boundary: IAutoMovieSoftBodyBoundarySample = {
    step: 1,
    capsules: [],
    anchors: [{ particle: 0, position: { x: 0, y: 0.5, z: 0 } }],
  };
  const run: AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration =
    AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries(domain)(initial);
  let load: IAutoMovieVector3 | undefined;
  run.advance(
    boundary,
    {
      step: (_step, _p, _v, loads): void => {
        load = loads[0];
      },
    },
    true,
  );
  const held: IAutoMovieSoftBodyState = run.read();
  TestValidator.predicate("held material point reports its constraint load", load !== undefined &&
    Math.hypot(load.x, load.y, load.z) > 0 && held.positions[1] === 0.5 && held.velocities[1] === 0);
  run.rewind();
  run.advance(boundary);
  TestValidator.equals(
    "replaying the same index-addressed boundary is deterministic",
    held,
    run.read(),
  );
  const moved: IAutoMovieSoftBodySurface = surface(held);
  TestValidator.equals(
    "surface reads the original material indices",
    domain.indices,
    moved.mesh.indices,
  );
  TestValidator.equals(
    "the retained rim addresses the moved grip",
    0.5,
    moved.mesh.positions[3 * rims![0]![0]! + 1],
  );

  const fallen: IAutoMovieSoftBodyState = AutoMovieEngineSoftBody.prepareSimulateSoftBody({
    ...domain,
    solver: { ...domain.solver, gravity: { x: 0, y: -8, z: 0 } },
    colliders: [{ kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: 0 }],
  })(1);
  TestValidator.predicate("contacts still project the indexed particles onto the floor", fallen.contacts === 24 &&
    fallen.positions.every((coordinate: number, index: number): boolean => index % 3 !== 1 || nclose(coordinate, 0, 1e-12)));

  TestValidator.predicate("a duplicate directed face cannot be sewn", !AutoMovieEngineSoftBody.validateSoftBodyDomain({
    domain: { ...domain, indices: [...domain.indices, ...domain.indices.slice(0, 3)] },
  }).success);
}

/** One stitched surface in physical index space with a pair of openings. */
function sewnPanel(): IAutoMovieIndexedSoftCloth {
  const rest: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row < 4; ++row)
    for (let column: number = 0; column < 6; ++column) {
      const a: number = row * 6 + column;
      rest.push(column, 0.25, row);
      if (row === 3 || column === 5 || (row === 1 && (column === 1 || column === 3))) continue;
      indices.push(a, a + 6, a + 1, a + 1, a + 6, a + 7);
    }
  return {
    type: "indexed-cloth",
    version: 1,
    units: "meter",
    id: "sewn-panel",
    rest,
    indices,
    mass: new Array<number>(24).fill(1),
    solver: {
      fixedStepDuration: 0.25,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 4,
      stretchCompliance: 0.001,
      dihedralCompliance: 0.001,
      referenceSpeed: 1,
      maxSteps: 4,
    },
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: true,
    contact: { thickness: 0.01, friction: 0 },
  };
}
