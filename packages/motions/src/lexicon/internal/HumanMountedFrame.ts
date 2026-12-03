import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { prepareCarryHumanPosture } from "../../posture/internal/prepareCarryHumanPosture";

/*
 * The model-aligned frame of a carrier's contact at each film second.
 * Parameter support: The carrier.
 * Parameter on: The carrier's subject id, for refusals.
 * Parameter id: The contact's id.
 * Returns: The reader.
 * When the carrier declares no such contact.
 */
export function HumanMountedFrame(
  support: IAutoMovieMotionHumanPropReader,
  on: string,
  id: string,
): HumanMountedFrame.Reader {
  const contact: IAutoMovieAffordance | undefined =
    support.prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
  if (contact === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "frame",
      value: id,
      feasible: {
        kind: "alternatives",
        values: (support.prop.affordances ?? []).map(
          (a: IAutoMovieAffordance): string => a.id,
        ),
      },
      reason: `${on} declares no contact ${id} to plan the mounted figures in`,
      fix: "name the carrier's seat or pad",
    });
  const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    contact.frame.rotation,
  );
  const point: ReturnType<NonNullable<typeof support.prop.point>> | undefined =
    support.prop.point?.(id);
  return (t: number): IAutoMovieRigidTransform => {
    const read: ReturnType<
      ReturnType<NonNullable<typeof support.prop.point>>
    > = point?.(t, support.state?.(t) ?? {});
    if (read?.rotation !== undefined)
      return {
        position: read.point,
        rotation: AutoMovieEngineQuaternion.multiply(read.rotation, back),
      };
    const frame: IAutoMovieRigidTransform = support.frame(t);
    return {
      position: carryHumanPoint(frame, contact.frame.translation),
      rotation: frame.rotation,
    };
  };
}

/*
 * The moving frame a mounted performance is planned in: one of the carrier's
 * own contacts, read where the carrier has it at each film second, with its
 * axes turned back to the carrier model's own (`+Z` the carrier's front, `+Y`
 * its up, `+X` its left). A contact on a horse's trunk rides the trunk's pitch
 * and bob as well as the horse's trajectory, so a posture carried by this frame
 * stays on the saddle or the pad the contact belongs to.
 */
export namespace HumanMountedFrame {
  /*
   * A carrier frame at a film second.
   */
  export type Reader = (t: number) => IAutoMovieRigidTransform;

  /*
   * A carrier contact's world point at a film second: the carrier's own moving
   * reading, or the contact's model point under the carrier's frame where it
   * publishes none.
   * Parameter support: The carrier.
   * Parameter id: The contact's id, which the carrier declares.
   * Returns: A reader of film seconds, giving world metres.
   */
  export function prepareContact(
    support: IAutoMovieMotionHumanPropReader,
    id: string,
  ): (t: number) => IAutoMovieVector3 {
    const declared: IAutoMovieAffordance | undefined =
      support.prop.affordances?.find(
        (a: IAutoMovieAffordance): boolean => a.id === id,
      );
    const point: ReturnType<NonNullable<typeof support.prop.point>> | undefined =
      support.prop.point?.(id);
    return (t: number): IAutoMovieVector3 => {
      const read: ReturnType<
        ReturnType<NonNullable<typeof support.prop.point>>
      > = point?.(t, support.state?.(t) ?? {});
      if (read !== undefined) return read.point;
      return carryHumanPoint(support.frame(t), declared!.frame.translation);
    };
  }

  /*
   * The hands the entry already holds on the first figure's contacts: each
   * whose arm goal lies in the world within a hand's length of the contact it
   * is to hold, as a ride's held reins do.
   * Parameter body: The body.
   * Parameter entry: The entered posture, in the world.
   * Parameter support: The carrier.
   * Parameter first: The first figure.
   * Parameter start: The performance's start, film seconds.
   * Returns: The hands held from the start.
   */
  export function held(
    body: IAutoMovieMotionHumanBody,
    entry: IAutoMovieMotionHumanPosture,
    support: IAutoMovieMotionHumanPropReader,
    first: IAutoMovieMotionHumanMounted.IFigure,
    start: number,
  ): AutoMovieHumanSide[] {
    const out: AutoMovieHumanSide[] = [];
    for (const side of ["left", "right"] as const) {
      const id: string | undefined =
        side === "left" ? first.supports?.leftHand : first.supports?.rightHand;
      const arm: IAutoMovieMotionHumanPosture["limbs"]["leftArm"] =
        side === "left" ? entry.limbs.leftArm : entry.limbs.rightArm;
      if (
        id !== undefined &&
        arm !== undefined &&
        arm.on === undefined &&
        AutoMovieEngineVector3.distance(
          arm.point,
          prepareContact(support, id)(start),
        ) <= body.measure.hand
      )
        out.push(side);
    }
    return out;
  }
  /*
   * The identity frame a posture is planned in before it is carried.
   */
  export const LOCAL: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  /*
   * Seconds either side a carrier's surge is read over when it declares no
   * stride (provisional).
   */
  export const SURGE: number = 0.5;

  /*
   * The carrier's forward acceleration at a second, metres per second squared:
   * its trajectory's surge, as when a horse bolts or pulls up, without its strides'
   * own fore-and-aft pulses.
   * Parameter carrier: The frame reader.
   * Parameter stride: The carrier's stride period, seconds; `SURGE` either side
   * when absent.
   * Returns: A reader of film seconds, giving the acceleration along the
   * carrier's level forward, positive when it speeds up.
   */
  export function prepareSurge(
    carrier: Reader,
    stride: number | undefined,
  ): (t: number) => number {
    const h: number = stride ?? SURGE;
    const scale: number = 1 / (h * h);
    return (t: number): number => {
      const now: IAutoMovieRigidTransform = carrier(t);
      const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        now.rotation,
        {
          x: 0,
          y: 0,
          z: 1,
        },
      );
      const level: number = Math.hypot(ahead.x, ahead.z);
      if (level < 1e-9) return 0;
      const second: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.subtract(
            carrier(t + h).position,
            now.position,
          ),
          AutoMovieEngineVector3.subtract(
            carrier(t - h).position,
            now.position,
          ),
        ),
        scale,
      );
      return (second.x * ahead.x + second.z * ahead.z) / level;
    };
  }

  /*
   * A posture re-expressed from one frame to another: its world points and
   * goals carried rigidly, and its whole attitude, heading, pitch and roll,
   * turned by the frames' turn, the heading kept on the unwrapped branch the
   * posture had.
   * Parameter posture: The posture in `from`.
   * Parameter from: The frame the posture is given in.
   * Parameter to: The frame it is moved to.
   * Returns: The moved posture.
   */
  export function move(
    posture: IAutoMovieMotionHumanPosture,
    from: IAutoMovieRigidTransform,
    to: IAutoMovieRigidTransform,
  ): IAutoMovieMotionHumanPosture {
    const carried: IAutoMovieMotionHumanPosture =
      prepareCarryHumanPosture(from)(posture)(to);
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      to.rotation,
      AutoMovieEngineQuaternion.inverse(from.rotation),
    );
    const attitude: Pick<IAutoMovieMotionHumanPosture, MoveAttitude> =
      humanPostureHeadingAngles(
        AutoMovieEngineQuaternion.multiply(turn, humanPostureHeading(posture)),
      );
    return {
      ...carried,
      yaw: attitude.yaw + 360 * Math.round((carried.yaw - attitude.yaw) / 360),
      pitch: attitude.pitch,
      roll: attitude.roll,
    };
  }

  /*
   * Lay a carried plan's arms in the carrier's own frame: the plan's world
   * postures are brought into the carrier contact's frame, where a held hold
   * barely moves, the arms are laid there by `lay` (a planned arm trajectory), and
   * the laid postures are carried back into the world at each second. A trajectory
   * laid in the world would chase a hold the carrier sweeps away between its
   * instants.
   * Parameter plan: The plan, its postures in the world.
   * Parameter carrier: The carrier contact's frame reader.
   * Parameter start: The plan's start, film seconds.
   * Parameter lay: Lays the arms on a plan whose postures are in the carrier's
   * frame.
   * Returns: The plan with its arms laid in the carrier's frame.
   */
  export function traced(
    plan: IAutoMovieMotionHumanActionPlan,
    carrier: Reader,
    start: number,
    lay: (
      local: IAutoMovieMotionHumanActionPlan,
    ) => IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    const toLocal = (read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read =>
      (t, projection, evaluation) => move(
        read(t, projection, evaluation),
        carrier(start + t),
        LOCAL,
      );
    const toWorld = (read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read =>
      (t, projection, evaluation) => move(
        read(t, projection, evaluation),
        LOCAL,
        carrier(start + t),
      );
    const local: IAutoMovieMotionHumanActionPlan = {
      ...plan,
      posture: toLocal(plan.posture),
      preparePosture: (channels) =>
        toLocal(plan.preparePosture?.(channels) ?? plan.posture),
    };
    const laid: IAutoMovieMotionHumanActionPlan = lay(local);
    return {
      ...laid,
      posture: toWorld(laid.posture),
      preparePosture: (channels) =>
        toWorld(laid.preparePosture?.(channels) ?? laid.posture),
    };
  }

  /*
   * How far out from a held limb's surface the palm lies, metres: a hand's
   * thickness (provisional).
   */
  export const SKIN: number = 0.03;

  /*
   * Where a hand holds a partner's bone: on the partner's body surface, out
   * from the partner's hips through the bone, level, by the thigh's radius and
   * the palm's thickness; the bone's joint itself where it stands over the
   * hips.
   * Parameter partner: The partner as the performance reads it.
   * Parameter bone: The bone held.
   * Returns: A reader of film seconds, giving world metres.
   */
  export function preparePartnerHold(
    partner: IAutoMovieMotionHumanPerformerReader,
    bone: AutoMovieHumanoidBone,
  ): (t: number) => IAutoMovieVector3 {
    const held: number = AutoMovieEngineBoneIndex[bone];
    const wanted: readonly AutoMovieHumanoidBone[] = [bone, "hips"];
    const readBones = partner.prepareBones(wanted);
    const clearance: number = partner.body.measure.thighRadius + SKIN;
    return (t: number): IAutoMovieVector3 => {
      const bones: ReturnType<typeof readBones> = readBones(t);
      const point: IAutoMovieVector3 = bones[held]!.worldPosition;
      const out: IAutoMovieVector3 = {
        ...AutoMovieEngineVector3.subtract(
          point,
          bones[AutoMovieEngineBoneIndex.hips]!.worldPosition,
        ),
        y: 0,
      };
      return AutoMovieEngineVector3.length(out) < 1e-6
        ? point
        : AutoMovieEngineVector3.add(
            point,
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.normalize(out),
              clearance,
            ),
          );
    };
  }
}

/*
 * A point given in a frame, in the world.
 */
function carryHumanPoint(
  frame: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    point,
  );
  return {
    x: frame.position.x + turned.x,
    y: frame.position.y + turned.y,
    z: frame.position.z + turned.z,
  };
}

/*
 * The alternatives of `MoveAttitude`'s site.
 */
type MoveAttitude = "yaw" | "pitch" | "roll";
