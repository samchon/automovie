import {
  AutoMovieEngineGeometry,
  AutoMovieEnginePlanarRegion,
  AutoMovieEngineSolidSplit,
} from "@automovie/engine";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshTopology,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose, throwsError } from "../../internal/predicates";

/**
 * Close both halves of a plane cut without filling voids or joining fragments.
 *
 * Scenarios:
 * 1. Split a hollow square prism through its bore. Both halves retain the
 *    bore, have equal volume, and share caps with opposite normals.
 * 2. Move the cut across a U prism so that one half has two components.
 * 3. Replay both outputs, refuse a plane through a source vertex, and return
 *    no mesh for the empty half of a plane outside the solid.
 */
export function test_engine_geometry_solid_split(): void {
  const hollow: IAutoMovieMesh = AutoMovieEnginePlanarRegion.extrude({
    outer: square(2),
    holes: [square(1)],
    depth: 2,
  });
  const plane: AutoMovieEngineSolidSplit.IPlane = {
    origin: { x: 0, y: 0, z: 0 },
    normal: { x: 0, y: 0, z: 1 },
  };
  const { negative, positive }: AutoMovieEngineSolidSplit.ISplit =
    AutoMovieEngineSolidSplit.splitByPlane(hollow, plane);
  check(negative!, 12, 1);
  check(positive!, 12, 1);
  const below: ReturnType<typeof AutoMovieEngineGeometry.createMeshWindingQuery> =
    AutoMovieEngineGeometry.createMeshWindingQuery(negative!);
  const above: ReturnType<typeof AutoMovieEngineGeometry.createMeshWindingQuery> =
    AutoMovieEngineGeometry.createMeshWindingQuery(positive!);
  TestValidator.predicate(
    "the square bore remains empty through both caps",
    !below([0, 0, -0.5]).inside &&
      !above([0, 0, 0.5]).inside &&
      below([1.5, 0, -0.5]).inside &&
      above([1.5, 0, 0.5]).inside,
  );
  TestValidator.predicate(
    "the same annular cap has opposite outward winding",
    nclose(capArea(negative!), 12, 1e-12) &&
      nclose(capArea(positive!), -12, 1e-12),
  );
  TestValidator.equals(
    "replaying the exact plane and source yields the same owned buffers",
    AutoMovieEngineSolidSplit.splitByPlane(hollow, plane),
    { negative, positive },
  );
  const original: number = hollow.positions[0]!;
  const other: number = positive!.positions[0]!;
  negative!.positions[0] = 9;
  TestValidator.predicate(
    "the two halves and the source keep independent buffers",
    hollow.positions[0] === original && positive!.positions[0] === other,
  );

  const channel: IAutoMovieMesh = AutoMovieEnginePlanarRegion.extrude({
    outer: [
      { x: -2, y: -2 },
      { x: 2, y: -2 },
      { x: 2, y: 2 },
      { x: 1, y: 2 },
      { x: 1, y: -1 },
      { x: -1, y: -1 },
      { x: -1, y: 2 },
      { x: -2, y: 2 },
    ],
    depth: 2,
  });
  const separated: AutoMovieEngineSolidSplit.ISplit =
    AutoMovieEngineSolidSplit.splitByPlane(channel, {
      origin: plane.origin,
      normal: { x: 0, y: 1, z: 0 },
    });
  check(separated.negative!, 12, 1);
  check(separated.positive!, 8, 2);

  TestValidator.predicate(
    "a plane through authored vertices refuses rather than inventing a rim",
    throwsError(() =>
      AutoMovieEngineSolidSplit.splitByPlane(hollow, {
        ...plane,
        origin: { x: 0, y: 0, z: 1 },
      }),
    ),
  );
  const uncut: AutoMovieEngineSolidSplit.ISplit =
    AutoMovieEngineSolidSplit.splitByPlane(hollow, {
      ...plane,
      origin: { x: 0, y: 0, z: 2 },
    });
  TestValidator.equals("the outside half has no solid", uncut.positive, null);
  check(uncut.negative!, 24, 1);
}

function square(radius: number): IAutoMoviePlanarPoint[] {
  return [
    { x: -radius, y: -radius },
    { x: radius, y: -radius },
    { x: radius, y: radius },
    { x: -radius, y: radius },
  ];
}

function check(mesh: IAutoMovieMesh, volume: number, components: number): void {
  const topology: IAutoMovieMeshTopology =
    AutoMovieEngineGeometry.inspectMeshTopology(mesh);
  TestValidator.predicate(
    "the cut half has its closed outward volume in cubic metres",
    topology.watertight &&
      topology.degenerate === 0 &&
      nclose(topology.volume, volume, 1e-12),
  );
  const pieces: ReturnType<typeof AutoMovieEngineGeometry.measureMeshPieces> =
    AutoMovieEngineGeometry.measureMeshPieces(mesh);
  TestValidator.predicate(
    "disconnected halves keep every component with consistent winding",
    pieces.length === components &&
      pieces.every((piece): boolean => piece.manifold && piece.consistentlyWound),
  );
}

function capArea(mesh: IAutoMovieMesh): number {
  const triangles: number[] = AutoMovieEngineGeometry.triangleIndicesOf(
    mesh,
    "solid split cap",
  );
  const positions: number[] = mesh.positions;
  let doubled: number = 0;
  for (let first: number = 0; first < triangles.length; first += 3) {
    const a: number = triangles[first]! * 3;
    const b: number = triangles[first + 1]! * 3;
    const c: number = triangles[first + 2]! * 3;
    if (positions[a + 2] !== 0 || positions[b + 2] !== 0 || positions[c + 2] !== 0)
      continue;
    doubled +=
      (positions[b]! - positions[a]!) * (positions[c + 1]! - positions[a + 1]!) -
      (positions[b + 1]! - positions[a + 1]!) * (positions[c]! - positions[a]!);
  }
  return doubled / 2;
}
