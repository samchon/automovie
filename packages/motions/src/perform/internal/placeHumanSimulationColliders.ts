import {
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalMaterial,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanPerformanceProp,
} from "../../internal/human-performance-reading/prepareHumanPerformanceProp";
import { prepareReadHumanGrips } from "../../internal/human-contact-windows/prepareReadHumanGrips";

/*
 * The scene's solids a simulated window can strike, as kinematic bodies of the
 * window's world: every prop with colliders and every obstacle whose bounds
 * over the window come within the bodies' reach, so a body that falls onto a
 * table or against a wall rests on it instead of passing through.
 *
 * A prop moves as the performance places it at each step
 * (`AutoMovieMotionHumanPerformance.prop`); a prop a simulated performer grips or wears during
 * the window rides that performer's hand or bone and is left out, since a
 * kinematic body cannot follow a solved hand. An obstacle is the prism over its
 * footprint from its bottom to its top, placed by its motion when it moves
 * (`HumanObstacleMotion`). The scene declares no contact material for a prop or
 * an obstacle, so each takes the simulated bodies' own (`material`), and a
 * contact pair then combines that one value. A kinematic body's mass never
 * enters the solve, so each carries a unit mass and inertia only for profile
 * admission.
 * Parameter state: The resolved performance.
 * Parameter subjects: The simulated performers.
 * Parameter clock: The window's first film second, interval count and rate.
 * Parameter reach: The bodies' swept world box over the window, metres.
 * Parameter material: The simulated bodies' contact material.
 * Returns: The kinematic bodies and the box widened to contain them.
 * When an obstacle with openings comes within reach: one
 * convex solid cannot keep its openings open.
 */
export function placeHumanSimulationColliders(
  state: IAutoMovieMotionHumanPerformanceState,
  subjects: readonly string[],
  clock: placeHumanSimulationColliders.IClock,
  reach: placeHumanSimulationColliders.IBox,
  material: IAutoMoviePhysicalMaterial,
): placeHumanSimulationColliders.IResult {
  let box: placeHumanSimulationColliders.IBox = {
    minimum: { ...reach.minimum },
    maximum: { ...reach.maximum },
  };
  const bodies: IAutoMoviePhysicalSimulationInput.IBody[] = [];
  const times: readonly number[] = Array.from(
    { length: clock.count + 1 },
    (_: unknown, step: number): number => clock.start + step / clock.rate,
  );
  const meets: (bounds: IAutoMoviePhysicalShapeBounds.IResult) => boolean =
    prepareWithin(reach);
  for (const { prop } of state.props) {
    if (prop.shapes === undefined || prop.shapes.length === 0) continue;
    if (prop.soft !== undefined || carried(state, prop, subjects, clock))
      continue;
    const displayed: ReturnType<typeof prepareHumanPerformanceProp> =
      prepareHumanPerformanceProp(state, prop.subject);
    const frames: IAutoMovieRigidTransform[] = times.map(
      (t: number): IAutoMovieRigidTransform => displayed(t),
    );
    const placed: readonly IAutoMoviePhysicalShape[] = prop.shapes;
    const swept: readonly IAutoMoviePhysicalShapeBounds.IResult[] = bounds(
      frames,
      placed,
    );
    if (!swept.some(meets)) continue;
    box = swept.reduce(grown, box);
    bodies.push(solid(`prop:${prop.subject}`, frames, placed, material));
  }
  for (const obstacle of state.obstacles) {
    const frames: IAutoMovieRigidTransform[] = times.map(
      prepareFrame(obstacle),
    );
    const prismPoints: IAutoMovieVector3[] = [
      obstacle.bottom,
      obstacle.top,
    ].flatMap((y: number): IAutoMovieVector3[] =>
      obstacle.footprint.map(
        (corner: IAutoMovieVector3): IAutoMovieVector3 => ({
          x: corner.x,
          y,
          z: corner.z,
        }),
      ),
    );
    const prism: IAutoMoviePhysicalShape[] = [
      {
        id: "solid",
        material: material.id,
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        kind: "hull",
        points: prismPoints,
        hull: AutoMovieEnginePhysicalHullFaces.build(prismPoints),
      },
    ];
    const swept: readonly IAutoMoviePhysicalShapeBounds.IResult[] = bounds(
      frames,
      prism,
    );
    if (!swept.some(meets)) continue;
    if (obstacle.apertures !== undefined && obstacle.apertures.length > 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "window",
        value: obstacle.subject,
        feasible: null,
        reason: `the obstacle ${obstacle.subject} has openings within the window's reach, and one convex solid would close them`,
        fix: "simulate a window whose bodies stay clear of the obstacle, or describe its solid parts as obstacles without openings",
      });
    box = swept.reduce(grown, box);
    bodies.push(solid(`obstacle:${obstacle.subject}`, frames, prism, material));
  }
  return { bodies, box };
}

/*
 * Companion types of placeHumanSimulationColliders.
 */
export namespace placeHumanSimulationColliders {
  /*
   * A window's grid: its first film second, interval count and intervals per
   * second.
   */
  export interface IClock {
    /*
     * First film second, step zero.
     */
    start: number;

    /*
     * Intervals in the window.
     */
    count: number;

    /*
     * Intervals per second.
     */
    rate: number;
  }

  /*
   * A world-axis box, metres.
   */
  export interface IBox {
    /*
     * Least corner.
     */
    minimum: IAutoMovieVector3;

    /*
     * Greatest corner.
     */
    maximum: IAutoMovieVector3;
  }

  /*
   * The solids within reach and the box that holds them and the reach.
   */
  export interface IResult {
    /*
     * Kinematic bodies, props then obstacles, in the performance's order.
     */
    bodies: IAutoMoviePhysicalSimulationInput.IBody[];

    /*
     * The reach widened to the solids' bounds.
     */
    box: IBox;
  }
}

/*
 * Whether a simulated performer grips or wears the prop at some instant of the
 * window.
 */
function carried(
  state: IAutoMovieMotionHumanPerformanceState,
  prop: IAutoMovieMotionHumanProp,
  subjects: readonly string[],
  clock: placeHumanSimulationColliders.IClock,
): boolean {
  if (prop.worn !== undefined && subjects.includes(prop.worn.subject)) return true;
  const { start }: placeHumanSimulationColliders.IClock = clock;
  const end: number = start + clock.count / clock.rate;
  return prepareReadHumanGrips(state, prop.subject)().some(
    (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
      subjects.includes(grip.subject) && grip.start <= end && start <= grip.end,
  );
}

/*
 * An obstacle's frame at a film second: its motion's place and heading, or the
 * world frame when it stands still.
 */
function prepareFrame(
  obstacle: IAutoMovieMotionHumanObstacle,
): (t: number) => IAutoMovieRigidTransform {
  const { motion }: IAutoMovieMotionHumanObstacle = obstacle;
  if (motion === undefined)
    return (): IAutoMovieRigidTransform => ({
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    });
  const turn: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return (t: number): IAutoMovieRigidTransform => {
    const placed: IAutoMovieMotionHumanObstacle.IMotionResult = motion(t);

    // HumanObstacleMotion.footprint turns the own frame by the heading about
    // +Y, x' = x cos h + z sin h and z' = -x sin h + z cos h: the rotation
    // by h about +Y, on the floor.
    return {
      position: { x: placed.position.x, y: 0, z: placed.position.z },
      // The yaw is in degrees, the unit the axis-angle reader takes.
      rotation: turn(placed.yaw),
    };
  };
}

/*
 * Every collider's bounds at every step.
 */
function bounds(
  frames: readonly IAutoMovieRigidTransform[],
  shapes: readonly IAutoMoviePhysicalShape[],
): readonly IAutoMoviePhysicalShapeBounds.IResult[] {
  return shapes.flatMap(
    (
      shape: IAutoMoviePhysicalShape,
    ): IAutoMoviePhysicalShapeBounds.IResult[] => {
      const of: ReturnType<
        typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds
      > = AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape);
      return frames.map(
        (
          pose: IAutoMovieRigidTransform,
        ): IAutoMoviePhysicalShapeBounds.IResult => of(pose),
      );
    },
  );
}

/*
 * Whether a collider's bounds meet the box.
 */
function prepareWithin({
  minimum,
  maximum,
}: placeHumanSimulationColliders.IBox): (
  bounds: IAutoMoviePhysicalShapeBounds.IResult,
) => boolean {
  return ({ min, max }: IAutoMoviePhysicalShapeBounds.IResult): boolean =>
    min.x <= maximum.x &&
    minimum.x <= max.x &&
    min.y <= maximum.y &&
    minimum.y <= max.y &&
    min.z <= maximum.z &&
    minimum.z <= max.z;
}

/*
 * The box widened to a collider's bounds.
 */
function grown(
  { minimum, maximum }: placeHumanSimulationColliders.IBox,
  { min, max }: IAutoMoviePhysicalShapeBounds.IResult,
): placeHumanSimulationColliders.IBox {
  return {
    minimum: {
      x: Math.min(minimum.x, min.x),
      y: Math.min(minimum.y, min.y),
      z: Math.min(minimum.z, min.z),
    },
    maximum: {
      x: Math.max(maximum.x, max.x),
      y: Math.max(maximum.y, max.y),
      z: Math.max(maximum.z, max.z),
    },
  };
}

/*
 * One kinematic single-segment body following its frames.
 */
function solid(
  id: string,
  frames: readonly IAutoMovieRigidTransform[],
  shapes: readonly IAutoMoviePhysicalShape[],
  material: IAutoMoviePhysicalMaterial,
): IAutoMoviePhysicalSimulationInput.IBody {
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const profile: IAutoMoviePhysicalProfile = {
    id,
    mass: 1,
    centerOfMass: { x: 0, y: 0, z: 0 },
    segments: [
      {
        bone: "root",
        mass: 1,
        neutral: origin,
        centerOfMass: { x: 0, y: 0, z: 0 },
        inertia: { x: 1, y: 1, z: 1 },
        inertiaRotation: AutoMovieEngineQuaternion.identity(),
        shapes: shapes.map(
          (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape => ({
            ...shape,
            material: material.id,
          }),
        ),
      },
    ],
    joints: [],
    materials: [{ ...material }],
    provenance:
      "A scene solid moved kinematically through a simulated window; its unit mass never enters the solve.",
  };
  return {
    id,
    profile,
    mode: { kind: "kinematic" },
    targets: frames.map(
      (
        pose: IAutoMovieRigidTransform,
      ): IAutoMoviePhysicalSimulationInput.ITarget => ({
        strength: 1,
        segments: { root: pose },
      }),
    ),
    rootStiffness: 0,
    rootDamping: 0,
    maximumRootForce: 0,
    complianceDuration: 0,
    complianceStrength: 1,
  };
}
