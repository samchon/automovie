import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HUMAN_ARM_SURFACE_PROBE } from "../../../../../packages/motions/src/internal/arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../../../../packages/motions/src/internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import {
  prepareHumanArmMotionDisplacement,
} from "../../../../../packages/motions/src/internal/arm-trajectory/clearance/prepareHumanArmMotionDisplacement";
import type {
  IHumanArmSegmentMotion,
} from "../../../../../packages/motions/src/internal/arm-trajectory/clearance/IHumanArmSegmentMotion";
import {
  measureHumanArmSegmentMotions,
} from "../../../../../packages/motions/src/internal/arm-trajectory/clearance/measureHumanArmSegmentMotions";
import {
  prepareHumanArmMotionBoundWaypoints,
} from "../../../../../packages/motions/src/internal/arm-trajectory/clearance/prepareHumanArmMotionBoundWaypoints";
import {
  prepareHumanArmMotionBoundStates,
} from "../../../../../packages/motions/src/internal/arm-trajectory/clearance/prepareHumanArmMotionBoundStates";
import {
  prepareHumanArmMotionCoverage,
} from "../../../../../packages/motions/src/internal/arm-trajectory/clearance/prepareHumanArmMotionCoverage";
import type {
  IHumanArmMotionBoundRead,
} from "../../../../../packages/motions/src/internal/arm-trajectory/clearance/IHumanArmMotionBoundRead";
import { prepareHumanArmColliderReaders } from "../../../../../packages/motions/src/internal/arm-shape/HumanArmShapes";
import type { IHumanArmSeedSpace } from "../../../../../packages/motions/src/internal/arm-trajectory/IHumanArmSeedSpace";
import type { IHumanArmTrajectoryContextProblem } from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/IHumanArmTrajectoryContextProblem";
import {
  prepareHumanArmTrajectoryContext,
} from "../../../../../packages/motions/src/internal/arm-trajectory/prepareHumanArmTrajectoryContext";
import { preparePlaceHumanArm } from "../../../../../packages/motions/src/internal/arm-placement/preparePlaceHumanArm";
import { readHumanArmSeedSpace } from "../../../../../packages/motions/src/internal/arm-trajectory/readHumanArmSeedSpace";
import { splitHumanArmCoordinates } from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/splitHumanArmCoordinates";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/IContext";
import { prepareGenerator } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/human-arm-connect/prepareGenerator";
import type { IQuery as IHumanArmConnectQuery } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/human-arm-connect/IQuery";
import type { Cover as HumanArmConnectCover } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/human-arm-connect/Cover";
import { connect as humanArmConnectConnect } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/human-arm-connect/connect";

/**
 * The arm's motion bound covers every point its validity reads, and a state a
 * reading's margin certifies is valid when read itself.
 *
 * Scenarios:
 *
 * 1. Two hundred seeded pairs of both arms' coordinates, up to 60 units from rest:
 *    every surface probe and every point on each collider shape's bounding
 *    sphere moves no farther than its segment's joint travel plus its own
 *    distance from that joint times the rotation's chord (`motions`), nor than
 *    the arm's `displacement`.
 * 2. Two hundred seeded valid states drawn uniformly within the planner's own
 *    space (`readHumanArmSeedSpace`), each with a neighbour up to 1 unit
 *    away in every free coordinate: wherever the state's reading covers the
 *    neighbour, the neighbour's own reading is within `TOLERANCE`; at least one
 *    neighbour is covered.
 * 3. A state whose reading covers itself is not covered at another waypoint or
 *    with its task points.
 * 4. RRT-Connect through a gate with and without a reading whose margin is the
 *    distance to the gate returns the same path, reading fewer states.
 */
export async function test_motions_posture_arm_motion_bound(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  };
  const rest: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [0, 0, 0],
    lower: [0, 0, 0],
    hand: [0, 0, 0],
  };
  const base: IHumanArmTrajectoryContextProblem["bases"][number] = {
    pose,
    others: [],
  };
  const c: IHumanArmTrajectoryModelContext = prepareHumanArmTrajectoryContext(
    body,
    ["right", "left"],
  )({
    body,
    times: [0, 1],
    bases: [base, base],
    arms: [
      { side: "right", rest, sites: [] },
      { side: "left", rest, sites: [] },
    ],
  });
  const random = prepareGenerator(4329);
  let drawIndex = 0;
  const draw = () => random(drawIndex++);
  const near = (arm: readonly number[], spread: number): number[] =>
    arm.map((v: number): number => v + (2 * draw() - 1) * spread);

  // 1. The bound covers every read point, by its own lever and by its
  // segment's whole reach.
  const places = c.setups.map((setup, a) =>
    preparePlaceHumanArm(setup)(c.frames[a]![0]!),
  );
  const displacements = c.frames.map((frames) =>
    prepareHumanArmMotionDisplacement(frames[0]!.reach),
  );
  let worst: number = -Infinity;
  let whole: number = -Infinity;
  for (let i: number = 0; i < 200; ++i)
    c.rest.forEach((arm: readonly number[], a: number): void => {
      const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![0]!;
      const p: IAutoMovieMotionHumanArmGeometry.IPlaced = places[a]!(near(arm, 60));
      const q: IAutoMovieMotionHumanArmGeometry.IPlaced = places[a]!(near(arm, 60));
      const motions: IHumanArmSegmentMotion[] =
        measureHumanArmSegmentMotions(p, q);
      const bound: number = displacements[a]!(p, q);
      const from: IPoint[] = points(frame, p);
      points(frame, q).forEach((x: IPoint, j: number): void => {
        const moved: number = AutoMovieEngineVector3.distance(
          x.point,
          from[j]!.point,
        );
        const motion: IHumanArmSegmentMotion = motions[x.segment]!;
        const joint: IAutoMovieVector3 = [p.shoulder, p.elbow, p.wrist][
          x.segment
        ]!;
        worst = Math.max(
          worst,
          moved -
            (motion.travel +
              AutoMovieEngineVector3.distance(from[j]!.point, joint) *
                motion.chord),
        );
        whole = Math.max(whole, moved - bound);
      });
    });
  TestValidator.predicate(
    `no read point moves past its lever's bound (worst ${worst.toExponential(2)} m)`,
    worst <= ROUNDING,
  );
  TestValidator.predicate(
    `no read point moves past the arm's bound (worst ${whole.toExponential(2)} m)`,
    whole <= ROUNDING,
  );

  // 2. A covered neighbour is valid.
  const space: IHumanArmSeedSpace = readHumanArmSeedSpace(c);
  const within = (spread: number, from?: readonly number[]): number[] =>
    space.low.map((low: number, i: number): number =>
      from === undefined
        ? low + draw() * (space.high[i]! - low)
        : from[i]! + (2 * draw() - 1) * (space.high[i]! > low ? spread : 0),
    );
  const waypoints = prepareHumanArmMotionBoundWaypoints(c);
  const states = prepareHumanArmMotionBoundStates(c, waypoints);
  const covers = prepareHumanArmMotionCoverage(c);
  let read: number = 0;
  let covered: number = 0;
  let refused: number = 0;
  for (let i: number = 0; read < 200 && i < 20000; ++i) {
    const flat: number[] = within(0);
    const p: number[][] = splitHumanArmCoordinates(flat);
    const reading: IHumanArmMotionBoundRead | null = states.read({
      k: 0,
      q: p,
      tasks: false,
    });
    if (reading === null) continue;
    ++read;
    const q: number[][] = splitHumanArmCoordinates(within(1, flat));
    if (!covers(reading)(states.compared({ k: 0, q, tasks: false }))) continue;
    ++covered;
    if (!(waypoints[0]!.approach(q).value <= HUMAN_ARM_TRAJECTORY_TOLERANCE))
      ++refused;
  }
  TestValidator.equals("valid states read", read, 200);
  TestValidator.predicate(`neighbours covered (${covered})`, covered > 0);
  TestValidator.equals(
    "covered neighbours refused by their own reading",
    refused,
    0,
  );

  // 3. Another waypoint or the hold's task points are read themselves.
  let same: number[][] = [];
  let other: IHumanArmMotionBoundRead | null = null;
  while (
    other === null ||
    !covers(other)(states.compared({ k: 0, q: same, tasks: false }))
  ) {
    same = splitHumanArmCoordinates(within(0));
    other = states.read({ k: 0, q: same, tasks: false });
  }
  TestValidator.equals(
    "the state itself at another waypoint or with its task points",
    [
      covers(other)(states.compared({ k: 1, q: same, tasks: false })),
      covers(other)(states.compared({ k: 0, q: same, tasks: true })),
    ],
    [false, false],
  );

  // 4. The same path, fewer states read. A valid state's margin is its
  // distance from the gate, largest coordinate first.
  const gate = (q: readonly number[]): number =>
    Math.max(q[0]! - 0.3, 0.4 - q[1]!, q[1]! - 0.6, 0);
  function connect(margins: boolean): {
    path: number[][] | null;
    reads: number;
  } {
    let reads: number = 0;
    const valid = (q: readonly number[]): boolean => {
      ++reads;
      return q[1]! < 0.4 || q[1]! > 0.6 || q[0]! >= 0.3;
    };
    const query: IHumanArmConnectQuery<readonly number[]> = {
      start: [-1, 0],
      goal: [1, 1],
      low: [-2],
      high: [2],
      discs: [],
      valid,
      scale: 1,
      velocities: [10],
      ...(margins
        ? {
            reading: {
              state: (q: readonly number[]) => q,
              cover: (
                q: readonly number[],
              ): HumanArmConnectCover<readonly number[]> | null =>
                valid(q)
                  ? (other: readonly number[]): boolean =>
                      Math.max(
                        Math.abs(other[0]! - q[0]!),
                        Math.abs(other[1]! - q[1]!),
                      ) < gate(q)
                  : null,
            },
          }
        : {}),
    };
    return { path: humanArmConnectConnect(query), reads };
  }
  const plain: { path: number[][] | null; reads: number } = connect(false);
  const advanced: { path: number[][] | null; reads: number } = connect(true);
  TestValidator.equals("the same path", advanced.path, plain.path);
  TestValidator.predicate(
    `fewer states read (${advanced.reads} of ${plain.reads})`,
    advanced.reads < plain.reads,
  );
}

/**
 * Binary64 rounding of a displacement of points a metre from the shoulder,
 * metres: far below a micrometre.
 */
const ROUNDING: number = 1e-9;

/**
 * A point the arm's validity reads, and the segment carrying it: 0 the upper
 * arm, 1 the forearm, 2 the hand.
 */
interface IPoint {
  point: IAutoMovieVector3;
  segment: number;
}

/**
 * The points an arm's validity reads: its surface probes, and on each collider
 * shape its bounding sphere's centre and six points on that sphere fixed in the
 * shape's frame.
 */
function points(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
): IPoint[] {
  const segment = (owner: "upper" | "lower" | "hand"): number =>
    owner === "upper" ? 0 : owner === "lower" ? 1 : 2;
  const out: IPoint[] = placed.probes
    .slice(HUMAN_ARM_SURFACE_PROBE)
    .map((probe: readonly [IAutoMovieVector3, number], i: number): IPoint => ({
      point: probe[0],
      segment: segment(frame.surface[i]!.owner),
    }));
  const owners: number[] = frame.colliders.flatMap(
    (collider: IAutoMovieMotionHumanArmGeometry.IFrameCollider): number[] =>
      collider.shapes.map((): number => segment(collider.owner)),
  );
  prepareHumanArmColliderReaders(frame)(placed).forEach(
    (shape: IAutoMovieMotionHumanArmGeometry.IShape, j: number): void => {
      out.push({ point: shape.centre, segment: owners[j]! });
      for (const axis of AXES)
        out.push({
          point: AutoMovieEngineVector3.add(
            shape.centre,
            AutoMovieEngineVector3.scale(
              AutoMovieEngineQuaternion.rotateVector(shape.pose.rotation, axis),
              shape.radius,
            ),
          ),
          segment: owners[j]!,
        });
    },
  );
  return out;
}

/** The six unit directions. */
const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: -1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: -1, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: 0, y: 0, z: -1 },
];
