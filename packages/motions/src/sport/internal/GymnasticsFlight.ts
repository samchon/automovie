import {
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { prepareHumanFloorRestHeight } from "../../internal/floor-support/prepareHumanFloorRestHeight";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * The airborne kernel of the gymnastic and jumping laws: a body in flight is a
 * set of joint angles, a heading and a tip, placed where its centre of mass
 * lies on the drag-free parabola its take-off speed gives.
 *
 * A flight posture is written by its joints alone, with no limb goal, so
 * placing it by its centre moves only its root and the centre read from it is
 * the one the film shows; a posture a law wrote with limb goals is first frozen
 * into the joints its own resolution gives. A rigid turn carries either kind,
 * its world goals going round with its root.
 *
 * The physics is the drag-free projectile's closed form, as the jump's flight
 * uses it: the centre rises and falls under gravity alone, so a take-off's
 * vertical speed fixes the flight time to any height, and a body that keeps its
 * shape turns at the constant mean rate of its kept angular momentum, so a
 * turn's angle is that rate times the time. A turn about the centre of mass
 * leaves that point on its parabola.
 */
export namespace GymnasticsFlight {
  /*
   * The mass model of a body.
   * Parameter body: The body.
   * Returns: The body's canonical segment model, prepared when that body is
   * created.
   */
  export function model(
    body: Pick<IAutoMovieMotionHumanBody, "massModel">,
  ): IAutoMovieResolveCenterOfMass.IModel {
    return body.massModel;
  }

  /*
   * A posture written by its achieved clinical angles, its limb goals cleared
   * and other raw fields kept under their original ownership.
   * Parameter body: The body.
   * Parameter posture: The posture, with or without limb goals.
   * Parameter projection: Optional genuine same-body ROM projector borrowed only
   * during this synchronous solve.
   * Returns: The raw view with actual clinical joints and no limb goals; other
   * raw fields, including any digit/rotation demands, remain unchanged.
   */
  export function prepareFrozen(
    body: IAutoMovieMotionHumanBody,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture =>
      frozenView(posture, resolve(posture).pose);
  }

  /*
   * Resolve one actual source once and expose its original frozen clinical view
   * beside the actual canonical pose, so a caller can also read its COM.
   * Parameter body: The unchanged canonical body.
   * Parameter posture: The original raw posture, whose complete goals still resolve
   * before freezing.
   * Parameter projection: Optional genuine same-body ROM projector borrowed only
   * for this source query.
   * Returns: The raw view with limb goals cleared and the same actual resolver
   * pose; copied clinical tuples are separate from canonical joint records,
   * while other raw fields, including any digit/rotation demands, retain
   * frozen's original borrowed ownership.
   */
  export function prepareFreeze(
    body: IAutoMovieMotionHumanBody,
  ): (posture: IAutoMovieMotionHumanPosture) => IFreezeResult {
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    return (posture: IAutoMovieMotionHumanPosture): IFreezeResult => {
      const pose: IAutoMoviePose = resolve(posture).pose;
      return { posture: frozenView(posture, pose), pose };
    };
  }

  /*
   * The centre of mass of a posture.
   * Parameter body: The body.
   * Parameter model: Its mass model.
   * Parameter posture: The posture.
   * Parameter projection: Optional genuine same-body direct ROM projector borrowed
   * only during this synchronous reading.
   * Returns: World metres.
   */
  export function prepareCentre(
    body: IAutoMovieMotionHumanBody,
    model: IAutoMovieResolveCenterOfMass.IModel,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
    const canonical: boolean = model === body.massModel;
    let requested: readonly AutoMovieHumanoidBone[];
    if (canonical) requested = body.colliders.bones;
    else {
      const massBones: AutoMovieHumanoidBone[] = [];
      for (const segment of model.segments)
        if (!massBones.includes(segment.bone)) massBones.push(segment.bone);
      requested = massBones;
    }
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      requested,
    );
    const place: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace
    > =
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
      const pose: IAutoMoviePose = resolve(posture).pose;
      const bones: IAutoMovieResolvedBones = read(pose);
      return place(bones);
    };
  }

  /*
   * A posture moved so its centre of mass is at a point.
   * Parameter body: The body.
   * Parameter model: Its mass model.
   * Parameter posture: A posture written by joints.
   * Parameter at: Where its centre goes, world metres.
   * Returns: The posture with its root moved.
   */
  export function preparePlaced(
    body: IAutoMovieMotionHumanBody,
    model: IAutoMovieResolveCenterOfMass.IModel,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    at: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanPosture {
    const centre: ReturnType<typeof prepareCentre> = prepareCentre(body, model);
    return (
      posture: IAutoMovieMotionHumanPosture,
      at: IAutoMovieVector3,
    ): IAutoMovieMotionHumanPosture => ({
      ...posture,
      root: AutoMovieEngineVector3.add(
        posture.root,
        AutoMovieEngineVector3.subtract(at, centre(posture)),
      ),
    });
  }

  /*
   * A posture with no roll turned rigidly about a world point: about the
   * vertical by `yaw`, then about the turned body's left axis by `pitch`, so
   * its heading becomes its own plus `yaw` and its tip its own plus `pitch`.
   * The root and every world limb goal (its point, its bend hint and its
   * rotation) go round with it; a goal attached to a bone moves with that bone
   * already and is kept.
   *
   * Prepare rigid turns of one unchanged no-roll posture about one fixed
   * world-metre pivot. The caller keeps the source and its borrowed nested
   * articulation/goals unchanged until it releases the returned reader.
   * Parameter posture: The original unchanged raw posture, with roll zero.
   * Parameter pivot: The unchanged world pivot, metres.
   * Returns: A reader of yaw and pitch increments in degrees, retaining the
   * original turn order and raw-goal policy.
   * When the source has a roll the original turn cannot carry.
   */
  export function prepareTurned(
    posture: IAutoMovieMotionHumanPosture,
    pivot: IAutoMovieVector3,
  ): (yaw: number, pitch: number) => IAutoMovieMotionHumanPosture {
    if (Math.abs(posture.roll) > 1e-9)
      throw new Error("GymnasticsFlight.turned turns a posture with no roll");
    const before: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      humanPostureHeading(posture),
    );
    const rootOffset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      posture.root,
      pivot,
    );
    function round(
      turn: IAutoMovieQuaternion,
      offset: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(turn, offset),
      );
    }
    function prepareCarried(
      goal: IAutoMovieHumanLimbGoal | undefined,
    ): ((turn: IAutoMovieQuaternion) => IAutoMovieHumanLimbGoal) | undefined {
      if (goal === undefined) return undefined;
      if (goal.on !== undefined) return () => goal;
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        goal.point,
        pivot,
      );
      const bend: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        goal.bend,
        pivot,
      );
      const attitude: IAutoMovieHumanLimbGoal["rotation"] = goal.rotation;
      return (turn) => ({
        ...goal,
        point: round(turn, point),
        bend: round(turn, bend),
        ...(attitude === undefined
          ? {}
          : { rotation: AutoMovieEngineQuaternion.multiply(turn, attitude) }),
      });
    }
    const leftArm = prepareCarried(posture.limbs.leftArm);
    const rightArm = prepareCarried(posture.limbs.rightArm);
    const leftLeg = prepareCarried(posture.limbs.leftLeg);
    const rightLeg = prepareCarried(posture.limbs.rightLeg);
    return (yaw: number, pitch: number): IAutoMovieMotionHumanPosture => {
      const after: Pick<IAutoMovieMotionHumanPosture, PrepareTurnedAfter> = {
        yaw: posture.yaw + yaw,
        pitch: posture.pitch + pitch,
        roll: 0,
      };
      const heading: IAutoMovieQuaternion = humanPostureHeading(after);
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        heading,
        before,
      );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      if (leftArm !== undefined) limbs.leftArm = leftArm(turn);
      if (rightArm !== undefined) limbs.rightArm = rightArm(turn);
      if (leftLeg !== undefined) limbs.leftLeg = leftLeg(turn);
      if (rightLeg !== undefined) limbs.rightLeg = rightLeg(turn);
      return { ...posture, ...after, root: round(turn, rootOffset), limbs };
    };
  }

  /*
   * The seconds a centre launched at a height with a vertical speed takes to
   * come down to another height.
   * Parameter from: The launch height, metres.
   * Parameter vy: The vertical launch speed, m/s, positive upward.
   * Parameter to: The height it comes down to, metres.
   * Returns: Seconds, positive; null when the parabola never reaches that
   * height on its way down after the launch.
   */
  export function fall(from: number, vy: number, to: number): number | null {
    const discriminant: number =
      vy * vy - 2 * AutoMovieEngineGravity.STANDARD * (to - from);
    if (discriminant < 0) return null;
    const t: number =
      (vy + Math.sqrt(discriminant)) / AutoMovieEngineGravity.STANDARD;
    return t > 0 ? t : null;
  }

  /*
   * The centre of a drag-free flight at a second of it.
   * Parameter from: The centre at launch, world metres.
   * Parameter velocity: The launch velocity, m/s.
   * Parameter t: Seconds since the launch.
   * Returns: World metres.
   */
  export function prepareAt(
    from: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
  ): (t: number) => IAutoMovieVector3 {
    const fall: number = 0.5 * AutoMovieEngineGravity.STANDARD;
    return (t: number): IAutoMovieVector3 => ({
      x: from.x + velocity.x * t,
      y: from.y + velocity.y * t - fall * t * t,
      z: from.z + velocity.z * t,
    });
  }

  /*
   * Prepare this unchanged body's original lowest-point reading for all actual
   * postures in one touchdown search, without retaining a sample.
   * Parameter body: The fixed canonical body, rig and physical profile.
   * Returns: A reader of each current posture and optional synchronous FK/ROM
   * loans, returning the original lowest world height in metres.
   */
  export function prepareLowest(
    body: IAutoMovieMotionHumanBody,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => number {
    const rest: ReturnType<typeof prepareHumanFloorRestHeight> =
      prepareHumanFloorRestHeight(body);
    return (
      posture: IAutoMovieMotionHumanPosture,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): number => posture.root.y - rest(posture, projection);
  }

  /*
   * The first second at which a falling body's lowest point comes down to a
   * height.
   * Parameter start: A second at which the lowest point is above the height.
   * Parameter end: A later second at which it is at or below it.
   * Parameter lowest: The lowest point's height at a second.
   * Parameter height: The height, metres.
   * Returns: The second, within a tenth of a millisecond, or within adjacent
   * seconds where they lie further apart than that.
   */
  export function touchdown(
    start: number,
    end: number,
    lowest: (t: number) => number,
    height: number,
  ): number {
    let low: number = start;
    let high: number = end;
    while (high - low > 1e-4) {
      const middle: number = (low + high) / 2;
      if (middle === low || middle === high) break;
      if (lowest(middle) > height) low = middle;
      else high = middle;
    }
    return high;
  }

  /*
   * Copy actual canonical clinical values under the original limb-only freeze
   * policy.
   */
  function frozenView(
    posture: IAutoMovieMotionHumanPosture,
    pose: IAutoMoviePose,
  ): IAutoMovieMotionHumanPosture {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of pose.joints as readonly IAutoMovieJointPose[])
      // A joint the pose leaves unset stands at clinical zero, as the
      // resolver itself reads it.
      joints[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    return { ...posture, joints, limbs: {} };
  }
}

/*
 * The alternatives of `PrepareTurnedAfter`'s site.
 */
type PrepareTurnedAfter = "yaw" | "pitch" | "roll";

/*
 * The record of `IFreezeResult`'s site.
 */
type IFreezeResult = {
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMoviePose;
};
