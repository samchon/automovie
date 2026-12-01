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
 * Preparing a shape fixes its world frame and admits a raw hull once.
 *
 * Scenarios:
 *
 * 1. The composed center is y=2.5 and the unit half-length ends at y=3.5. A later
 *    parent translation cannot move the prepared capsule.
 * 2. A bare point at y=4 reads 1/2 minus the 1/4 radius. At a point one metre
 *    sideways from the axis, a 1/8 taper reads 5/8.
 * 3. The center reads -1/4 after either distance branch and reverse queries
 *    recover the same bare-axis result. The axis and all offsets are dyadic.
 * 4. A tapered segment beside a raw cube reads 1/8 m. A direct search reads its
 *    input points once, and a prepared reader uses the same hull for each
 *    query.
 * 5. A hull saved without packed planes prepares them once per tapered search or
 *    once across repeated scalar queries of the prepared reader. A segment
 *    through its centre reads a depth of 1/2 m in either direction.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains that preparing a shape distance reader fixes the composed world frame before queries, including a later parent mutation.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a capsule reader, mutates its parent, and asks the same reader for point, tapered-segment and reversed reads. It counts packed-plane lookups on an unpacked cube during a direct search and across shuffled exterior, crossing and point queries.
 * @evidence contracts/development/testing.md#independent-expectations The initial composed center is y = 2.5, the cap axis reaches y = 3.5 and the radius is 1/4. Those lengths give 1/4 for the bare query, 5/8 for the tapered query and -1/4 at center.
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
  const read: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance
  > = AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(pose, capsule);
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
  const direct: number = AutoMovieEnginePhysics.physicalShapeSegmentDistance(
    identity,
    raw,
    start,
    end,
    taper,
  );
  TestValidator.predicate(
    "a tapered search admits the raw cube once",
    direct === 0.125 && pointReads === 1,
  );

  pointReads = 0;
  const cube = AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
    identity,
    raw,
  );
  TestValidator.predicate(
    "prepared queries reuse the same cube",
    cube(start, end, taper) === direct &&
      cube(end, start) === 0.25 &&
      cube(identity.position, identity.position) === -0.5 &&
      pointReads === 1,
  );

  let planeReads: number = 0;
  const unpacked: IAutoMoviePhysicalShapeHull = {
    ...raw,
    hull: {
      ...AutoMovieEnginePhysicalHullFaces.build(points),
      get flat(): undefined {
        ++planeReads;
        return undefined;
      },
    },
  };
  TestValidator.predicate(
    "direct taper prepares the unpacked cube once",
    AutoMovieEnginePhysics.physicalShapeSegmentDistance(
      identity,
      unpacked,
      start,
      end,
      taper,
    ) === 0.125 && planeReads === 1,
  );
  planeReads = 0;
  const unpackedRead: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance
  > = AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
    identity,
    unpacked,
  );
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
}
