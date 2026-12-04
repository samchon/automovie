import {
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * Prepared distance readers reuse geometry and preserve gaps at extreme scales.
 *
 * Scenarios:
 *
 * 1. The composed center is y=2.5 and the unit half-length ends at y=3.5. A later
 *    parent translation cannot move the prepared capsule.
 * 2. A bare point at y=4 reads 1/2 minus the 1/4 radius. At a point one metre
 *    sideways from the axis, a 1/8 taper reads 5/8.
 * 3. The center reads -1/4 after either distance branch and reverse queries
 *    recover the same bare-axis result. The axis and all offsets are dyadic.
 * 4. A tapered segment beside a raw cube reads 1/8 m. Preparing the shape reads
 *    its input points once across placements and queries.
 * 5. A hull saved without packed planes reads that field once at preparation.
 *    A segment through its centre reads a depth of 1/2 m in either direction.
 * 6. Two unit spheres 1e200 m apart have a gap within 1e185 m of 1e200 m.
 * 7. A sphere of radius 1e-200 m sits 3e-200 m from a cube's centre on its
 *    X axis. The face at X = 1e-200 m leaves a gap in [0.999e-200, 1.001e-200] m.
 *    Preparation reads the X extent at most once per corner and once for
 *    the solid query's copy.
 * 8. A signed minimum across unit spheres and a box keeps the cutoff for a
 *    separated pair, reads a touching pair and keeps the deepest penetration.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the fixed capsule placement, reused hull geometry and pair distance at extreme scales.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a capsule reader before mutating its parent. Counts hull reads during preparation and across shuffled queries, and box extent reads while preparing a pair. Reads pairs where squared distances overflow or underflow.
 * @evidence contracts/development/testing.md#independent-expectations The capsule centre, half-length and radius give the point gaps directly. The sphere pair subtracts both radii from the centre separation. The tiny sphere's surface is 1e-200 m beyond the cube's right face.
 */
export function test_engine_physics_physical_shape_distance_preparation(): void {
  const pose: IAutoMovieRigidTransform = {
    position: { x: 0, y: 2, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const capsule: IAutoMoviePhysicalShape = {
    kind: "capsule",
    id: "capsule",
    material: "solid",
    transform: {
      position: { x: 0, y: 0.5, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    halfLength: 1,
    radius: 0.25,
  };
  const read: AutoMovieEnginePhysics.ISegmentDistance =
    AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(capsule)(pose);
  pose.position.y = 20;
  const above: IAutoMovieVector3 = { x: 0, y: 4, z: 0 };
  const beside: IAutoMovieVector3 = { x: 1, y: 2.5, z: 0 };
  const center: IAutoMovieVector3 = { x: 0, y: 2.5, z: 0 };
  TestValidator.predicate(
    "capsule axis is fixed before first read",
    read(above, above) === 0.25,
  );
  TestValidator.predicate(
    "constant taper uses the fixed inverse frame",
    read(beside, beside, [0.125, 0.125]) === 0.625,
  );
  TestValidator.predicate(
    "future and past reads use the same geometry",
    read(center, center) === -0.25 && read(above, above) === 0.25,
  );

  const points: IAutoMovieVector3[] = [-0.5, 0.5].flatMap((x) =>
    [-0.5, 0.5].flatMap((y) => [-0.5, 0.5].map((z) => ({ x, y, z }))),
  );
  const identity: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: pose.rotation,
  };
  let pointReads: number = 0;
  const raw: IAutoMoviePhysicalShapeHull = {
    kind: "hull",
    id: "cube",
    material: "solid",
    transform: identity,
    get points(): IAutoMovieVector3[] {
      ++pointReads;
      return points;
    },
  };
  const start: IAutoMovieVector3 = { x: -0.25, y: 0.75, z: 0 };
  const end: IAutoMovieVector3 = { x: 0.25, y: 0.75, z: 0 };
  const taper: readonly [number, number] = [0, 0.125];
  const cubeAt = AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
    raw,
  );
  TestValidator.predicate(
    "preparation admits the raw cube once before placement",
    pointReads === 1,
  );
  const cube = cubeAt(identity);
  const raised = cubeAt({
    position: { x: 0, y: 0.125, z: 0 },
    rotation: identity.rotation,
  });
  TestValidator.predicate(
    "placements and segment queries reuse the admitted cube",
    cube(start, end, taper) === 0.125 &&
      cube(end, start) === 0.25 &&
      cube(identity.position, identity.position) === -0.5 &&
      raised(start, end) === 0.125 &&
      pointReads === 1,
  );

  let planeReads: number = 0;
  const unpacked: IAutoMoviePhysicalShapeHull = {
    kind: "hull",
    id: "unpacked-cube",
    material: "solid",
    transform: identity,
    points,
    hull: {
      ...AutoMovieEnginePhysicalHullFaces.build(points),
      get flat(): undefined {
        ++planeReads;
        return undefined;
      },
    },
  };
  const unpackedAt =
    AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(unpacked);
  TestValidator.predicate(
    "preparation reads the packed-plane field once",
    planeReads === 1,
  );
  const unpackedRead = unpackedAt(identity);
  const left: IAutoMovieVector3 = { x: -0.75, y: 0, z: 0 };
  const right: IAutoMovieVector3 = { x: 0.75, y: 0, z: 0 };
  TestValidator.predicate(
    "shuffled prepared queries share the packed cube",
    unpackedRead(start, end, taper) === 0.125 &&
      unpackedRead(left, right) === -0.5 &&
      unpackedRead(identity.position, identity.position) === -0.5 &&
      unpackedRead(end, start) === 0.25 &&
      unpackedRead(right, left) === -0.5 &&
      unpackedRead(start, end, taper) === 0.125 &&
      planeReads === 1,
  );

  const sphere: IAutoMoviePhysicalShape = {
    kind: "sphere",
    id: "unit-sphere",
    material: "solid",
    transform: identity,
    radius: 1,
  };
  const spherePair = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    sphere,
    { ...sphere, id: "other-unit-sphere" },
  );
  const wide: number = spherePair(identity, {
    position: { x: 1e200, y: 0, z: 0 },
    rotation: identity.rotation,
  });
  const sphereBox = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    sphere,
    {
      kind: "box",
      id: "unit-box",
      material: "solid",
      transform: identity,
      halfExtents: { x: 1, y: 1, z: 1 },
    },
  );
  const alongX = (x: number): IAutoMovieRigidTransform => ({
    position: { x, y: 0, z: 0 },
    rotation: identity.rotation,
  });
  const separated: number = sphereBox(identity, alongX(4), 0.5);
  const touching: number = sphereBox(identity, alongX(2), separated);
  const shallow: number = spherePair(identity, alongX(1.75), touching);
  const deep: number = sphereBox(identity, alongX(0.75), shallow);
  const kept: number = spherePair(identity, alongX(1.75), deep);
  TestValidator.equals(
    "the minimum includes touching and keeps the deeper signed distance",
    [0.5, 0, -0.25, -1.25, -1.25],
    [separated, touching, shallow, deep, kept],
  );

  let tinyXReads: number = 0;
  const tinyBox: IAutoMoviePhysicalShape = {
    kind: "box",
    id: "tiny-box",
    material: "solid",
    transform: identity,
    halfExtents: {
      get x(): number {
        ++tinyXReads;
        return 1e-200;
      },
      y: 1e-200,
      z: 1e-200,
    },
  };
  const tinySphere: IAutoMoviePhysicalShape = {
    ...sphere,
    id: "tiny-sphere",
    radius: 1e-200,
  };
  const tinyPair = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    tinyBox,
    tinySphere,
  );
  TestValidator.predicate(
    "box preparation shares the signed corners",
    tinyXReads <= 9,
  );
  const tiny: number = tinyPair(identity, {
    position: { x: 3e-200, y: 0, z: 0 },
    rotation: identity.rotation,
  });
  TestValidator.predicate(
    `extreme pair gaps stay in range (wide ${wide} m, tiny ${tiny} m)`,
    Math.abs(wide - 1e200) <= 1e185 && tiny >= 0.999e-200 && tiny <= 1.001e-200,
  );
}
