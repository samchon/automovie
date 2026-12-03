import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalTolerance } from "../../internal/PhysicalTolerance";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Read capsule–box distance and box witnesses across feature changes.
 *
 * Scenarios:
 *
 * 1. A face gap crosses zero at the capsule radius. Moving its axis across
 *    the face boundary adds an independent perpendicular component.
 * 2. Endpoint edge and corner projections give 3-4-5 and 1-2-2 lengths.
 *    Parallel face, parallel edge and rounded distance ties keep the first end.
 * 3. A crossing, a surface axis and a collapsed capsule retain their signed
 *    depths, surface witnesses and normals.
 * 4. Oblique axes have their closest point to an edge or corner at their
 *    midpoint. A through-axis reaches its unique deepest point at the centre.
 *    A tapered face query selects the end with greater widening.
 * 5. Both pair orders agree at 1e-9 m across reused, reordered placements.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the sign, feature, tie, degeneracy and taper cases.
 * @evidence contracts/development/testing.md#behavioral-verification Reads both prepared pair orders and the public scalar and nearest segment queries on translated and rotated fixtures.
 * @evidence contracts/development/testing.md#independent-expectations Face distance is a coordinate difference. Edge and corner offsets give Euclidean lengths. Symmetry locates the oblique midpoint.
 */
export function test_engine_physics_capsule_box_distance(): void {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const identity: IAutoMovieRigidTransform = {
    position: origin,
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const box: IAutoMoviePhysicalShape = {
    kind: "box",
    id: "box",
    material: "solid",
    transform: { ...identity, position: { x: 0.125, y: 0, z: 0 } },
    halfExtents: { x: 1, y: 1, z: 1 },
  };
  const capsule: IAutoMoviePhysicalShape = {
    kind: "capsule",
    id: "capsule",
    material: "solid",
    transform: identity,
    radius: 0.25,
    halfLength: 0.5,
  };
  const boxPose: IAutoMovieRigidTransform = {
    position: { x: 3, y: 4, z: 5 },
    rotation: { x: 0, y: 0, z: 1, w: 0 },
  };
  const radius: number = capsule.radius;
  const readPair = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    capsule,
    box,
  );
  const reversePair = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    box,
    capsule,
  );
  const nearest = AutoMovieEnginePhysics.preparePhysicalShapeNearest(box);
  const distance =
    AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(box)(boxPose);
  const xNormal: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const yNormal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const edgeSwitch: number = 1 / 1024;
  const edgeSwitchDistance: number = Math.hypot(edgeSwitch, 0.25);
  const cases: readonly IAxisCase[] = [
    ...[1.125, 1.25, 1.5].map(
      (y): IAxisCase => ({
        name: `face at ${y}`,
        start: { x: 1 - edgeSwitch, y, z: 0.5 },
        point: { x: 1 - edgeSwitch, y: 1, z: 0.5 },
        normal: yNormal,
        gap: y - 1,
      }),
    ),
    {
      name: "across the face boundary",
      start: { x: 1 + edgeSwitch, y: 1.25, z: 0.5 },
      point: { x: 1, y: 1, z: 0.5 },
      normal: {
        x: edgeSwitch / edgeSwitchDistance,
        y: 0.25 / edgeSwitchDistance,
        z: 0,
      },
      gap: edgeSwitchDistance,
    },
    {
      name: "edge at the axis endpoint",
      start: { x: 1.1875, y: 1.25, z: 0.5 },
      point: { x: 1, y: 1, z: 0.5 },
      normal: { x: 0.6, y: 0.8, z: 0 },
      gap: 0.3125,
    },
    {
      name: "corner at the axis endpoint",
      start: { x: 1.125, y: 1.25, z: 1.25 },
      point: { x: 1, y: 1, z: 1 },
      normal: { x: 1 / 3, y: 2 / 3, z: 2 / 3 },
      gap: 0.375,
    },
    {
      name: "parallel face",
      start: { x: 1.25, y: -0.5, z: 0 },
      point: { x: 1, y: -0.5, z: 0 },
      normal: xNormal,
      gap: 0.25,
      tied: true,
    },
    {
      name: "parallel edge",
      start: { x: 1.1875, y: -0.5, z: 1.25 },
      point: { x: 1, y: -0.5, z: 1 },
      normal: { x: 0.6, y: 0, z: 0.8 },
      gap: 0.3125,
      tied: true,
    },
    {
      name: "surface axis",
      start: { x: 1, y: -0.5, z: 0 },
      point: { x: 1, y: -0.5, z: 0 },
      normal: xNormal,
      gap: 0,
      tied: true,
    },
    {
      name: "interior axis with tied face depths",
      start: { x: 0.5, y: -0.5, z: 0 },
      point: { x: 1, y: -0.5, z: 0 },
      normal: xNormal,
      gap: -0.5,
      tied: true,
    },
  ];
  const tolerance: number = PhysicalTolerance.ACCUMULATED;
  for (const scenario of [...cases, ...cases.slice().reverse()]) {
    const { name, start, point, normal, gap, tied } = scenario;
    const end: IAutoMovieVector3 = { ...start, y: start.y + 1 };
    const pose: IAutoMovieRigidTransform = {
      position: world({ ...start, y: start.y + 0.5 }),
      rotation: boxPose.rotation,
    };
    const a: IAutoMovieVector3 = world(start);
    const b: IAutoMovieVector3 = world(end);
    const expected: number = gap - radius;
    const forward: number = readPair(pose, boxPose);
    const reverse: number = reversePair(boxPose, pose);
    TestValidator.predicate(
      `${name}: signed pair distance in both orders (${forward}, ${reverse})`,
      nclose(forward, expected, tolerance) &&
        nclose(reverse, expected, tolerance) &&
        Math.sign(forward) === Math.sign(expected) &&
        Math.sign(reverse) === Math.sign(expected),
    );
    const direct = nearest(boxPose, a, b);
    const flipped = nearest(boxPose, b, a);
    const surface: IAutoMovieVector3 = world(point);
    const flippedSurface: IAutoMovieVector3 = tied
      ? world({ ...point, y: end.y })
      : surface;
    const outward: IAutoMovieVector3 = {
      x: -normal.x,
      y: -normal.y,
      z: normal.z,
    };
    TestValidator.predicate(
      `${name}: scalar distance and ordered surface witnesses`,
      nclose(distance(a, b), gap, tolerance) &&
        nclose(distance(b, a), gap, tolerance) &&
        nclose(direct.distance, gap, tolerance) &&
        nclose(flipped.distance, gap, tolerance) &&
        vclose(direct.at, a, tolerance) &&
        vclose(flipped.at, tied ? b : a, tolerance) &&
        vclose(direct.point, surface, tolerance) &&
        vclose(flipped.point, flippedSurface, tolerance) &&
        vclose(direct.normal, outward, tolerance) &&
        vclose(flipped.normal, outward, tolerance),
    );
  }

  const axisPoint: IAutoMovieVector3 = world({ x: 1.25, y: 0, z: 0 });
  const collapsed = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    { ...capsule, halfLength: 0 },
    box,
  );
  const pointPose: IAutoMovieRigidTransform = {
    ...identity,
    position: axisPoint,
  };
  const pointRead = nearest(boxPose, axisPoint, axisPoint);
  TestValidator.predicate(
    "a zero-length capsule touches the box at its radius",
    collapsed(pointPose, boxPose) === 0 &&
      nclose(pointRead.distance, radius, tolerance) &&
      vclose(pointRead.at, axisPoint, tolerance) &&
      vclose(pointRead.point, world(xNormal), tolerance) &&
      vclose(pointRead.normal, { x: -1, y: 0, z: 0 }, tolerance),
  );

  const crossing = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    { ...capsule, halfLength: 1.5 },
    box,
  );
  const crossingPose: IAutoMovieRigidTransform = {
    position: world({ x: 0.5, y: 0, z: 0 }),
    rotation: boxPose.rotation,
  };
  const crossingRead = nearest(
    boxPose,
    world({ x: 0.5, y: -1.5, z: 0 }),
    world({ x: 0.5, y: 1.5, z: 0 }),
  );
  TestValidator.predicate(
    "a crossing keeps the deepest signed point on the original axis",
    nclose(crossing(crossingPose, boxPose), -0.75, tolerance) &&
      nclose(crossingRead.distance, -0.5, tolerance) &&
      Math.abs(crossingRead.at.y - 4) <= 0.5 + tolerance &&
      vclose(crossingRead.point, { ...crossingRead.at, x: 1.875 }, tolerance) &&
      vclose(crossingRead.normal, { x: -1, y: 0, z: 0 }, tolerance),
  );

  const thinFace = AutoMovieEnginePhysics.preparePhysicalShapeNearest({
    ...box,
    transform: identity,
    halfExtents: { x: Number.EPSILON / 2, y: 1, z: 1 },
  });
  const farther: IAutoMovieVector3 = {
    x: 1 + 3 * Number.EPSILON,
    y: -0.25,
    z: 0,
  };
  const closer: IAutoMovieVector3 = {
    x: 1 + 2 * Number.EPSILON,
    y: 0.25,
    z: 0,
  };
  TestValidator.predicate(
    "adjacent X coordinates round to the same face gap and keep the first end",
    vclose(thinFace(identity, farther, closer).at, farther, tolerance) &&
      vclose(thinFace(identity, closer, farther).at, closer, tolerance),
  );

  const obliqueA: IAutoMovieVector3 = world({ x: 2, y: 1.25, z: 0 });
  const obliqueB: IAutoMovieVector3 = world({ x: 1.25, y: 2, z: 0 });
  const edgeRead = nearest(boxPose, obliqueA, obliqueB);
  const diagonal: number = Math.SQRT1_2;
  TestValidator.predicate(
    "an oblique segment reaches its minimum in front of the edge midpoint",
    nclose(edgeRead.distance, 0.625 * Math.SQRT2, tolerance) &&
      vclose(
        edgeRead.at,
        world({ x: 1.625, y: 1.625, z: 0 }),
        PhysicalTolerance.CONVERGED,
      ) &&
      vclose(edgeRead.point, world({ x: 1, y: 1, z: 0 }), tolerance) &&
      vclose(
        edgeRead.normal,
        { x: -diagonal, y: -diagonal, z: 0 },
        PhysicalTolerance.CONVERGED,
      ),
  );

  const corner = nearest(
    boxPose,
    world({ x: 2, y: 1.25, z: 1.25 }),
    world({ x: 1.25, y: 2, z: 1.25 }),
  );
  TestValidator.predicate(
    "a corner minimum remains the closest point in the interior of the segment",
    nclose(corner.distance, Math.hypot(0.625, 0.625, 0.25), tolerance) &&
      vclose(
        corner.at,
        world({ x: 1.625, y: 1.625, z: 1.25 }),
        tolerance,
      ) &&
      vclose(corner.point, world({ x: 1, y: 1, z: 1 }), tolerance),
  );

  const through = nearest(
    boxPose,
    world({ x: 1.5, y: -0.75, z: 0.375 }),
    world({ x: -1.5, y: 0.75, z: -0.375 }),
  );
  TestValidator.predicate(
    "the deepest point of a diagonal crossing is the centre",
    nclose(through.distance, -1, tolerance) &&
      vclose(through.at, world(origin), tolerance),
  );

  const taper: readonly [number, number] = [0, 0.375];
  const taperA: IAutoMovieVector3 = world({ x: 1.25, y: -0.5, z: 0 });
  const taperB: IAutoMovieVector3 = world({ x: 1.25, y: 0.5, z: 0 });
  const tapered = AutoMovieEnginePhysics.preparePhysicalShapeNearest(
    box,
    taper,
  );
  const wideEnd = tapered(boxPose, taperA, taperB);
  TestValidator.predicate(
    "unequal radii move a flat face minimum to the wider end",
    nclose(distance(taperA, taperB, taper), -0.125, tolerance) &&
      nclose(wideEnd.distance, -0.125, tolerance) &&
      vclose(wideEnd.at, taperB, tolerance) &&
      vclose(wideEnd.point, world({ x: 1, y: 0.5, z: 0 }), tolerance) &&
      vclose(wideEnd.normal, { x: -1, y: 0, z: 0 }, tolerance),
  );

  function world({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: 2.875 - x, y: 4 - y, z: 5 + z };
  }
}

interface IAxisCase {
  name: string;
  start: IAutoMovieVector3;
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  gap: number;
  tied?: boolean;
}
