import {
  AutoMovieEnginePhysicalHull,
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";
import { PhysicalTolerance } from "../../internal/PhysicalTolerance";

/**
 * How far a native shape-pair distance may stand from its closed form, metres:
 * the native query's own convergence, which stops at about 1e-7 of a unit.
 */
const NATIVE_DISTANCE: number = 1e-7;

/**
 * A convex hull shape is read like the other shape kinds: its faces, mass,
 * nearest point, bounds, span, erosion and distance to another shape agree with
 * closed forms.
 *
 * Scenarios:
 *
 * 1. A box's eight corners with one point on a face and one point inside give six
 *    faces and eight vertices, the inside point reported buried by its depth of
 *    0.1 m, the centre at the origin, the corner radius and the 0.1 m inscribed
 *    depth.
 * 2. The same box moved to (1, 2, 3) has volume 0.08 m3, its centroid there and
 *    the principal moments per unit mass of a 1 x 0.4 x 0.2 m cuboid about the
 *    box's own axes; the unit tetrahedron has volume 1/6 and centroid (1/4,
 *    1/4, 1/4).
 * 3. A point 0.3 m off a face, a point 0.07 m inside and a point off a corner read
 *    the hand distance, surface point and normal, with the hull turned a
 *    quarter turn by its pose; over 200 fixed segments the hull and the box of
 *    the same corners read the same distance under two composed turns.
 * 4. The hull's world bounds equal the box's, and the span of each kind along an
 *    axis and a diagonal is the hand value.
 * 5. Eroding the box by 0.05 m leaves the box 0.05 m smaller on every side;
 *    eroding it by its whole inscribed depth is refused.
 * 6. Shape pairs read their hand distance in either order: two spheres, two
 *    overlapping capsules, two cubes face to face, and two cubes turned so that
 *    a pair of skew edges are their nearest features, as boxes and as hulls.
 * 7. A raw hull reuses its geometry within one pair query. Later calls read its
 *    current points, which give a new gap when the hull becomes narrower.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes hull construction, mass, signed reads, world bounds, directional span, erosion and pair distance for closed solids.
 * @evidence contracts/development/testing.md#behavioral-verification Builds cuboid and tetrahedron hulls, calls their shape readers directly, and compares placed hull segments with the same cuboid represented as a box. A raw hull reports point reads across independent pair queries.
 * @evidence contracts/development/testing.md#independent-expectations Dimensions fix the cuboid volume at 0.08 m³, the tetrahedron volume at 1/6, and the cuboid inradius at 0.1 m. Hand distances cover faces, corners and skew edges.
 */
export function test_engine_physics_create_physical_hull_shape(): void {
  const still: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const half: IAutoMovieVector3 = { x: 0.5, y: 0.2, z: 0.1 };
  function corners(h: IAutoMovieVector3): IAutoMovieVector3[] {
    return [-1, 1].flatMap((x: number): IAutoMovieVector3[] =>
      [-1, 1].flatMap((y: number): IAutoMovieVector3[] =>
        [-1, 1].map(
          (z: number): IAutoMovieVector3 => ({
            x: h.x * x,
            y: h.y * y,
            z: h.z * z,
          }),
        ),
      ),
    );
  }
  function close(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    e: number = PhysicalTolerance.ACCUMULATED,
  ): boolean {
    return (
      AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(a, b)) <= e
    );
  }
  function hullOf(
    points: IAutoMovieVector3[],
    transform: IAutoMovieRigidTransform = still,
  ): IAutoMoviePhysicalShape {
    return {
      id: "hull",
      material: "solid",
      transform,
      kind: "hull",
      points,
    };
  }
  function boxOf(
    h: IAutoMovieVector3,
    transform: IAutoMovieRigidTransform = still,
  ): IAutoMoviePhysicalShape {
    return {
      id: "box",
      material: "solid",
      transform,
      kind: "box",
      halfExtents: h,
    };
  }

  // 1. Faces, vertices and the buried point.
  const faces: IAutoMoviePhysicalHullFaces.IHull =
    AutoMovieEnginePhysicalHullFaces.build([
      ...corners(half),
      { x: 0.5, y: 0, z: 0 },
      { x: 0.1, y: 0, z: 0 },
    ]);
  TestValidator.predicate(
    "box hull faces",
    faces.faces.length === 6 &&
      faces.vertices.length === 8 &&
      faces.faces.every(
        (face: IAutoMoviePhysicalHullFaces.IFace): boolean =>
          face.loop.length === 4,
      ) &&
      Math.abs(faces.buried - 0.1) < PhysicalTolerance.ROUNDING &&
      close(faces.centre, { x: 0, y: 0, z: 0 }, PhysicalTolerance.ROUNDING) &&
      Math.abs(faces.radius - Math.sqrt(0.3)) < PhysicalTolerance.ROUNDING &&
      Math.abs(faces.depth - 0.1) < PhysicalTolerance.ROUNDING &&
      AutoMovieEnginePhysicalHullFaces.build(corners(half)).buried <=
        faces.tolerance,
  );

  // A factory hull shares the group's rotation and reads its scalar distance.
  const factory: ReturnType<
    typeof AutoMovieEnginePhysicalHull.createShapeFactory
  > = AutoMovieEnginePhysicalHull.createShapeFactory();
  const native: IAutoMoviePhysicalShape = factory.shape(
    "native",
    "solid",
    factory.offset(
      () => still.position,
      () => still.position,
    ),
    corners(half),
  );
  const scalar: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance
  > = AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(still, native);
  const inward: IAutoMovieVector3 = { x: 0, y: 0, z: 0.07 };
  assert.equal(native.transform.rotation, factory.rotation);
  assert(Math.abs(scalar(inward, inward) + 0.03) < PhysicalTolerance.ROUNDING);
  // 2. Mass properties.
  const moved: IAutoMovieVector3[] = corners(half).map(
    (p: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(p, { x: 1, y: 2, z: 3 }),
  );
  const mass: ReturnType<typeof AutoMovieEnginePhysics.hullMass> =
    AutoMovieEnginePhysics.hullMass(moved);
  const axes: IAutoMovieVector3[] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];
  TestValidator.predicate(
    "cuboid mass properties",
    Math.abs(mass.volume - 0.08) < PhysicalTolerance.ROUNDING &&
      close(
        mass.centerOfMass,
        { x: 1, y: 2, z: 3 },
        PhysicalTolerance.ROUNDING,
      ) &&
      Math.abs(mass.inertia.x - (0.16 + 0.04) / 12) <
        PhysicalTolerance.ROUNDING &&
      Math.abs(mass.inertia.y - (1 + 0.04) / 12) < PhysicalTolerance.ROUNDING &&
      Math.abs(mass.inertia.z - (1 + 0.16) / 12) < PhysicalTolerance.ROUNDING &&
      axes.every(
        (axis: IAutoMovieVector3): boolean =>
          Math.abs(
            Math.abs(
              AutoMovieEngineVector3.dot(
                AutoMovieEngineQuaternion.rotateVector(
                  mass.inertiaRotation,
                  axis,
                ),
                axis,
              ),
            ) - 1,
          ) < PhysicalTolerance.ACCUMULATED,
      ),
  );
  const tetrahedron: ReturnType<typeof AutoMovieEnginePhysics.hullMass> =
    AutoMovieEnginePhysics.hullMass([{ x: 0, y: 0, z: 0 }, ...axes]);
  TestValidator.predicate(
    "tetrahedron volume and centroid",
    Math.abs(tetrahedron.volume - 1 / 6) < PhysicalTolerance.ROUNDING &&
      close(
        tetrahedron.centerOfMass,
        { x: 0.25, y: 0.25, z: 0.25 },
        PhysicalTolerance.ROUNDING,
      ),
  );

  // 3. Nearest point, normal and distance. A quarter turn about Y carries the
  // hull's local X to world -Z and its local Z to world +X.
  const quarter: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 3 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 90),
  };
  const hull: IAutoMoviePhysicalShape = hullOf(corners(half));
  function point(
    pose: IAutoMovieRigidTransform,
    p: IAutoMovieVector3,
  ): IAutoMoviePhysicalShapeNearest.IResult {
    return AutoMovieEnginePhysics.physicalShapeNearest(pose, hull, p, p);
  }
  const off: IAutoMoviePhysicalShapeNearest.IResult = point(quarter, {
    x: 0,
    y: 0,
    z: 3.8,
  });
  const within: IAutoMoviePhysicalShapeNearest.IResult = point(quarter, {
    x: 0.03,
    y: 0,
    z: 3.3,
  });
  const corner: IAutoMoviePhysicalShapeNearest.IResult = point(still, {
    x: 0.8,
    y: 0.6,
    z: 0.4,
  });
  TestValidator.predicate(
    "hull nearest readings",
    Math.abs(off.distance - 0.3) < PhysicalTolerance.ACCUMULATED &&
      close(off.point, { x: 0, y: 0, z: 3.5 }) &&
      close(off.normal, { x: 0, y: 0, z: 1 }) &&
      Math.abs(within.distance + 0.07) < PhysicalTolerance.ACCUMULATED &&
      close(within.point, { x: 0.1, y: 0, z: 3.3 }) &&
      close(within.normal, { x: 1, y: 0, z: 0 }) &&
      Math.abs(corner.distance - Math.sqrt(0.34)) <
        PhysicalTolerance.ACCUMULATED &&
      close(corner.point, half) &&
      close(
        corner.normal,
        AutoMovieEngineVector3.scale(
          { x: 0.3, y: 0.4, z: 0.3 },
          1 / Math.sqrt(0.34),
        ),
      ),
  );
  const pose: IAutoMovieRigidTransform = {
    position: { x: 1, y: 2, z: 3 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 55),
  };
  const transform: IAutoMovieRigidTransform = {
    position: { x: 0.1, y: -0.2, z: 0.3 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 0, z: 1 }, 35),
  };
  const turnedHull: IAutoMoviePhysicalShape = hullOf(corners(half), transform);
  const turnedBox: IAutoMoviePhysicalShape = boxOf(half, transform);
  let seed: number = 12345;
  function random(): number {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  }
  function around(): IAutoMovieVector3 {
    return {
      x: 1 + 2 * (random() - 0.5),
      y: 2 + 2 * (random() - 0.5),
      z: 3 + 2 * (random() - 0.5),
    };
  }
  let worst: number = 0;
  for (let i: number = 0; i < 200; i++) {
    const a: IAutoMovieVector3 = around();
    const b: IAutoMovieVector3 = around();
    worst = Math.max(
      worst,
      Math.abs(
        AutoMovieEnginePhysics.physicalShapeNearest(pose, turnedHull, a, b)
          .distance -
          AutoMovieEnginePhysics.physicalShapeNearest(pose, turnedBox, a, b)
            .distance,
      ),
    );
  }
  TestValidator.predicate(
    `hull segments match the box (${worst})`,
    worst < NATIVE_DISTANCE,
  );

  // 4. Bounds and spans.
  const hullBounds: ReturnType<
    typeof AutoMovieEnginePhysics.physicalShapeBounds
  > = AutoMovieEnginePhysics.physicalShapeBounds(pose, turnedHull);
  const boxBounds: ReturnType<
    typeof AutoMovieEnginePhysics.physicalShapeBounds
  > = AutoMovieEnginePhysics.physicalShapeBounds(pose, turnedBox);
  const diagonal: IAutoMovieVector3 = {
    x: Math.SQRT1_2,
    y: Math.SQRT1_2,
    z: 0,
  };
  function spans(
    shape: IAutoMoviePhysicalShape,
    axis: IAutoMovieVector3,
    low: number,
    high: number,
  ): boolean {
    const [lo, hi]: readonly [number, number] =
      AutoMovieEnginePhysics.physicalShapeSpan(still, shape, axis);
    return (
      Math.abs(lo - low) < PhysicalTolerance.ROUNDING &&
      Math.abs(hi - high) < PhysicalTolerance.ROUNDING
    );
  }
  const along: number = 0.7 * Math.SQRT1_2;
  TestValidator.predicate(
    "bounds and spans",
    close(hullBounds.min, boxBounds.min, PhysicalTolerance.ROUNDING) &&
      close(hullBounds.max, boxBounds.max, PhysicalTolerance.ROUNDING) &&
      spans(hull, axes[0]!, -0.5, 0.5) &&
      spans(hull, diagonal, -along, along) &&
      spans(boxOf(half), diagonal, -along, along) &&
      spans(
        {
          id: "capsule",
          material: "solid",
          transform: still,
          kind: "capsule",
          radius: 0.1,
          halfLength: 0.3,
        },
        axes[1]!,
        -0.4,
        0.4,
      ) &&
      spans(
        {
          id: "capsule",
          material: "solid",
          transform: still,
          kind: "capsule",
          radius: 0.1,
          halfLength: 0.3,
        },
        axes[0]!,
        -0.1,
        0.1,
      ) &&
      spans(
        {
          id: "sphere",
          material: "solid",
          transform: {
            position: { x: 2, y: 0, z: 0 },
            rotation: still.rotation,
          },
          kind: "sphere",
          radius: 0.2,
        },
        axes[0]!,
        1.8,
        2.2,
      ),
  );

  // 5. Erosion.
  const eroded: IAutoMoviePhysicalShape = hullOf(
    AutoMovieEnginePhysics.physicalHullErode(corners(half), 0.05),
  );
  const erodedBounds: ReturnType<
    typeof AutoMovieEnginePhysics.physicalShapeBounds
  > = AutoMovieEnginePhysics.physicalShapeBounds(still, eroded);
  TestValidator.predicate(
    "eroded box",
    AutoMovieEnginePhysicalHullFaces.build(
      AutoMovieEnginePhysics.physicalHullErode(corners(half), 0.05),
    ).vertices.length === 8 &&
      close(
        erodedBounds.max,
        { x: 0.45, y: 0.15, z: 0.05 },
        PhysicalTolerance.ROUNDING,
      ) &&
      close(
        erodedBounds.min,
        { x: -0.45, y: -0.15, z: -0.05 },
        PhysicalTolerance.ROUNDING,
      ),
  );
  assert.throws(
    (): IAutoMovieVector3[] =>
      AutoMovieEnginePhysics.physicalHullErode(corners(half), 0.1),
    /volume/i,
  );

  // 6. Shape pairs.
  function at(
    x: number,
    degrees: number,
    axis: IAutoMovieVector3,
  ): IAutoMovieRigidTransform {
    return {
      position: { x, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.fromAxisAngle(axis, degrees),
    };
  }
  const cube: IAutoMovieVector3 = { x: 0.5, y: 0.5, z: 0.5 };
  function pair(
    poseA: IAutoMovieRigidTransform,
    a: IAutoMoviePhysicalShape,
    poseB: IAutoMovieRigidTransform,
    b: IAutoMoviePhysicalShape,
    expected: number,
  ): boolean {
    return (
      Math.abs(
        AutoMovieEnginePhysics.physicalShapePairDistance(poseA, a, poseB, b) -
          expected,
      ) < NATIVE_DISTANCE &&
      Math.abs(
        AutoMovieEnginePhysics.physicalShapePairDistance(poseB, b, poseA, a) -
          expected,
      ) < NATIVE_DISTANCE
    );
  }
  function ball(radius: number): IAutoMoviePhysicalShape {
    return {
      id: "sphere",
      material: "solid",
      transform: still,
      kind: "sphere",
      radius,
    };
  }
  const rod: IAutoMoviePhysicalShape = {
    id: "capsule",
    material: "solid",
    transform: still,
    kind: "capsule",
    radius: 0.1,
    halfLength: 0.3,
  };
  // Cube A turned 45 degrees about Y shows the edge along Y at x = 0.5 sqrt 2;
  // cube B at x = 3 turned 45 degrees about Z shows the edge along Z at
  // x = 3 - 0.5 sqrt 2. The two edges are skew and nearest at their middles.
  const skew: number = 3 - Math.SQRT2;
  const turnedY: IAutoMovieRigidTransform = at(0, 45, axes[1]!);
  const turnedZ: IAutoMovieRigidTransform = at(3, 45, axes[2]!);
  TestValidator.predicate(
    "shape pair distances",
    pair(still, ball(0.2), at(1, 0, axes[0]!), ball(0.3), 0.5) &&
      pair(still, rod, at(0.15, 0, axes[0]!), rod, -0.05) &&
      pair(still, boxOf(cube), at(2, 0, axes[0]!), boxOf(cube), 1) &&
      pair(still, hullOf(corners(cube)), at(2, 0, axes[0]!), boxOf(cube), 1) &&
      pair(turnedY, boxOf(cube), turnedZ, boxOf(cube), skew) &&
      pair(turnedY, hullOf(corners(cube)), turnedZ, boxOf(cube), skew) &&
      pair(
        turnedY,
        hullOf(corners(cube)),
        turnedZ,
        hullOf(corners(cube)),
        skew,
      ),
  );

  let points: IAutoMovieVector3[] = corners(cube);
  let pointReads: number = 0;
  const raw: IAutoMoviePhysicalShapeHull = {
    id: "raw cube",
    kind: "hull",
    material: "solid",
    transform: still,
    get points(): IAutoMovieVector3[] {
      ++pointReads;
      return points;
    },
  };
  const box: IAutoMoviePhysicalShape = boxOf(cube);
  const apart: IAutoMovieRigidTransform = at(2, 0, axes[0]!);
  const distance: number = AutoMovieEnginePhysics.physicalShapePairDistance(
    still,
    raw,
    apart,
    box,
  );
  const initialReads: number = pointReads;
  points = corners({ ...cube, x: 0.25 });
  const narrower: number = AutoMovieEnginePhysics.physicalShapePairDistance(
    still,
    raw,
    apart,
    box,
  );
  TestValidator.predicate(
    "raw pair binds its hull only for the current geometry",
    Math.abs(distance - 1) < NATIVE_DISTANCE &&
      Math.abs(narrower - 1.25) < NATIVE_DISTANCE &&
      initialReads === 2 &&
      pointReads === 4 &&
      raw.hull === undefined,
  );
}
