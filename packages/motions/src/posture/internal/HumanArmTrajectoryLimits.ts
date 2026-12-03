import { AutoMovieEngineQuaternion, AutoMovieEngineVector3, AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanQuadraticProgram,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmShapes } from "./HumanArmShapes";
import type { HumanArmSegment } from "./HumanArmSegment";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryPairs } from "./HumanArmTrajectoryPairs";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanArmTrajectoryLimitsRead } from "./IHumanArmTrajectoryLimitsRead";
import type { IHumanArmTrajectoryJacobiansJacobian } from "./IHumanArmTrajectoryJacobiansJacobian";
import { prepareHumanArmCarriedJacobian } from "./HumanArmTrajectoryJacobians";

/*
 * Read each limited point on the actual hand and the site's asked frame.
 * Parameter site: The task and its effector-local point limits.
 * Parameter frame: The posed material colliders of the arm and digits.
 * Returns: The reader of the points' geometric readings, none for a task
 * without limits, at the site's current world frame, including its moving
 * parent, and the actual hand.
 * When limits name no asked rotation.
 */
export function prepareHumanArmTrajectoryLimits(
  site: HumanArmTrajectoryModel.ISite,
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): (
  at: HumanArmTrajectoryPairs.ILocated,
  own: IAutoMovieMotionHumanArmGeometry.IPlaced,
) => IHumanArmTrajectoryLimitsRead[] {
  const skin: ReturnType<typeof prepareSkin> | undefined =
    site.skinDistance === undefined
      ? undefined
      : prepareSkin(frame, site.skinDistance);
  const held: ReturnType<typeof HumanArmTrajectoryPairs.prepareHeld> =
    HumanArmTrajectoryPairs.prepareHeld(site);
  const limits: readonly ILimit[] | undefined = site.limits?.map(
    (
      limit: NonNullable<HumanArmTrajectoryModel.ISite["limits"]>[number],
    ): ILimit => ({
      contact: limit.contact,
      pad: HumanArmTrajectoryPairs.preparePad(limit.contact),
      offset: AutoMovieEngineVector3.subtract(limit.contact, site.contact),
      allowance: Math.max(
        0,
        1000 * limit.bound - HUMAN_ARM_TRAJECTORY_TOLERANCE,
      ),
    }),
  );
  return (
    at: HumanArmTrajectoryPairs.ILocated,
    own: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ): IHumanArmTrajectoryLimitsRead[] => {
    const material: IHumanArmTrajectoryLimitsRead[] =
      skin === undefined ? [] : [skin(own, at.point)];
    if (limits === undefined) return material;
    // The asked rotation turned with the hand about the site's free axis
    // (`HumanArmTrajectoryPairs.prepareHeld`): points along the axis keep their places, as they do under
    // that turn.
    const rotation: IAutoMovieQuaternion | undefined = held(at, own.hand);
    if (rotation === undefined)
      throw new Error("Task point limits require an asked effector rotation");
    return material.concat(
      limits.map((limit: ILimit): IHumanArmTrajectoryLimitsRead => {
        const contact: IAutoMovieVector3 = limit.pad(own);
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          at.point,
          AutoMovieEngineQuaternion.rotateVector(rotation, limit.offset),
        );
        return {
          contact,
          point,
          distance:
            1000 *
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(contact, point),
            ),
          allowance: limit.allowance,
        };
      }),
    );
  };
}

/*
 * A limited point of the effector.
 */
interface ILimit {
  /*
   * The point in the effector's frame.
   */
  contact: IAutoMovieVector3;

  /*
   * Its point on an arm placed.
   */
  pad: ReturnType<typeof HumanArmTrajectoryPairs.preparePad>;

  /*
   * The point from the site's contact, in that frame.
   */
  offset: IAutoMovieVector3;

  /*
   * How far it may stand off its place, millimetres.
   */
  allowance: number;
}

/*
 * Linearise the limited points' distance bounds at one hold waypoint.
 * Parameter c: The trajectory context.
 * Parameter a: The arm.
 * Parameter k: The waypoint.
 * Parameter site: Its task.
 * Parameter index: The convex owner's variable mapping.
 * Returns: The reader of one affine distance row per nonzero task-point
 * residual, at the current merit evaluation and its placements, the shared
 * segment Jacobians at the iterate and the exact-penalty weight.
 */
export function prepareHumanArmTrajectoryLimitRows(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
  site: HumanArmTrajectoryModel.ISite,
  index: (a: number, k: number, f: number) => number,
): (
  at: HumanArmTrajectoryModel.IEvaluation,
  jac: readonly (readonly IHumanArmTrajectoryJacobiansJacobian[])[],
  weight: number,
) => IAutoMovieMotionHumanQuadraticProgram.IRow[] {
  if (site.limits === undefined && site.skinDistance === undefined)
    return (): IAutoMovieMotionHumanQuadraticProgram.IRow[] => [];
  const limits: ReturnType<typeof prepareHumanArmTrajectoryLimits> =
    prepareHumanArmTrajectoryLimits(site, c.frames[a]![k]!);
  const locate: ReturnType<
    ReturnType<typeof HumanArmTrajectoryPairs.prepareLocated>
  > = HumanArmTrajectoryPairs.prepareLocated(c, a)(k, site);
  const variables: readonly number[] = c.free[a]!.map(
    (_: number, f: number): number => index(a, k, f),
  );
  // The arm the site rides on, its segment's motion at the point and its
  // variables.
  const { on }: HumanArmTrajectoryModel.ISite = site;
  const parent: IParent | undefined =
    on === undefined
      ? undefined
      : {
          arm: on.arm,
          owner: on.owner,
          variables: c.free[on.arm]!.map((_: number, f: number): number =>
            index(on.arm, k, f),
          ),
        };
  return (
    at: HumanArmTrajectoryModel.IEvaluation,
    jac: readonly (readonly IHumanArmTrajectoryJacobiansJacobian[])[],
    weight: number,
  ): IAutoMovieMotionHumanQuadraticProgram.IRow[] => {
    const located: HumanArmTrajectoryPairs.ILocated = locate(
      (arm: number): IAutoMovieMotionHumanArmGeometry.IPlaced =>
        at.placed[arm]![k]!,
    );
    const carried: ReturnType<typeof prepareHumanArmCarriedJacobian> =
      prepareHumanArmCarriedJacobian(at.placed[a]![k]!, jac[a]![k]!);
    const ridden: ReturnType<typeof prepareHumanArmCarriedJacobian> | undefined =
      parent === undefined
        ? undefined
        : prepareHumanArmCarriedJacobian(
            at.placed[parent.arm]![k]!,
            jac[parent.arm]![k]!,
          );
    return limits(located, at.placed[a]![k]!).flatMap(
      (
        limit: IHumanArmTrajectoryLimitsRead,
        i: number,
      ): IAutoMovieMotionHumanQuadraticProgram.IRow[] => {
        if (limit.distance <= 1e-6) return [];
        const dir: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(limit.contact, limit.point),
          1000 / limit.distance,
        );
        return [
          {
            key: `t|${a}|${k}|${i}`,
            index: [...variables, ...(parent?.variables ?? [])],
            coef: [
              ...carried("hand", limit.contact).map(
                (column: IAutoMovieVector3): number =>
                  AutoMovieEngineVector3.dot(column, dir),
              ),
              ...(parent === undefined || ridden === undefined
                ? []
                : ridden(parent.owner, limit.point).map(
                    (column: IAutoMovieVector3): number =>
                      -AutoMovieEngineVector3.dot(column, dir),
                  )),
            ],
            l: -Infinity,
            u: limit.allowance - limit.distance,
            weight,
          },
        ];
      },
    );
  };
}

/*
 * The arm a site rides on, as its rows read it.
 */
interface IParent {
  /*
   * The arm.
   */
  arm: number;

  /*
   * The segment the site rides.
   */
  owner: HumanArmSegment;

  /*
   * Its variables at the waypoint.
   */
  variables: readonly number[];
}

/*
 * The closest material point of the union of hand and digit solids to the
 * requested site.
 */
function prepareSkin(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  bound: number,
): (
  own: IAutoMovieMotionHumanArmGeometry.IPlaced,
  point: IAutoMovieVector3,
) => IHumanArmTrajectoryLimitsRead {
  // The hand's and the digits' colliders alone, placed with the arm.
  const colliders = HumanArmShapes.prepareColliders(
    {
      ...frame,
      colliders: frame.colliders.filter(
        (
          collider: IAutoMovieMotionHumanArmGeometry.IFrameCollider,
        ): boolean => collider.owner === "hand",
      ),
    },
    (collider, shape) => {
      const bounded = HumanArmShapes.prepareBounded(
        collider.bone,
        collider.part,
        shape,
      );
      const nearest = prepareNearest(shape);
      return (pose) => ({ ...bounded(pose), nearest });
    },
  );
  const allowance: number = Math.max(
    0,
    1000 * bound - HUMAN_ARM_TRAJECTORY_TOLERANCE,
  );
  return (
    own: IAutoMovieMotionHumanArmGeometry.IPlaced,
    point: IAutoMovieVector3,
  ): IHumanArmTrajectoryLimitsRead => {
    let nearest: IAutoMoviePhysicalShapeNearest.IResult | undefined;
    for (const placed of colliders(own)) {
      if (
        nearest !== undefined &&
        AutoMovieEngineVector3.distance(placed.centre, point) - placed.radius >
          nearest.distance
      )
        continue;
      const read: IAutoMoviePhysicalShapeNearest.IResult = placed.nearest(
        placed.pose,
        point,
        point,
      );
      if (nearest === undefined || read.distance < nearest.distance)
        nearest = read;
    }
    if (nearest === undefined)
      throw new Error("A material hand contact requires a hand collider");
    return {
      contact: nearest.point,
      point,
      distance: 1000 * Math.abs(nearest.distance),
      allowance,
    };
  };
}

function prepareNearest(
  shape: Parameters<typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest>[0],
): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest> {
  try {
    return AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
