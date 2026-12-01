import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolveContactEvents,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import type { IHumanSweptWeapon } from "./IHumanSweptWeapon";

/*
 * A prepared weapon as the engine's contact search sweeps it: its capsule on
 * the frame of the bone or the prop that carries it, over the part of its
 * window the placed action plays, bounded by the speed it declares.
 *
 * Modeled on fcl's `ContinuousCollisionObject`, a shape on a motion with a
 * motion bound (`tbv_motion_bound_visitor-inl.h`).
 */
export function sweepHumanWeapon(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
  segment: IAutoMovieMotionHumanSegment,
  weapon: IAutoMovieMotionHumanPreparedWeapon,
): IHumanSweptWeapon {
  const from: number = Math.max(segment.start + weapon.from, segment.entryTime);
  const to: number = Math.min(segment.start + weapon.to, segment.end);
  function axis(seconds: number): IAutoMovieResolveContactEvents.IWeaponFrame {
    if (seconds < from || seconds > to) return { position: FAR, tail: FAR };
    const frame: IAutoMovieRigidTransform =
      weapon.prop === undefined
        ? carried(
            HumanPerformanceRead.bones(
              self,
              subject,
              seconds,
              [weapon.bone],
            )[AutoMovieEngineBoneIndex[weapon.bone]]!,
          )
        : HumanPerformanceRead.prop(self, weapon.prop, seconds);
    return {
      position: AutoMovieEngineRigidTransform.point(frame, weapon.tip),
      tail: AutoMovieEngineRigidTransform.point(frame, weapon.tail),
    };
  }
  return {
    id: `${subject}|${segment.index}:${weapon.id}`,
    owner: subject,
    // A stop arrests the whole limb, so the capsules on one limb of one action
    // stop together as one part.
    group: `${subject}|${segment.index}:${motionHumanChannel(weapon.bone)}`,
    radius: weapon.radius,
    ...(weapon.tailRadius === undefined
      ? {}
      : { tailRadius: weapon.tailRadius }),
    from,
    to,
    position: (seconds: number): IAutoMovieVector3 => axis(seconds).position,
    sample: axis,
    tail: (seconds: number): IAutoMovieVector3 => axis(seconds).tail!,
    speed:
      (): IAutoMovieResolveContactEvents.Speed =>
      (at: number): number | undefined =>
        at < from ? undefined : at >= to ? 0 : weapon.speed,
  };
}

/*
 * A bone's frame as a rigid transform.
 */
function carried(bone: IAutoMovieResolvedBone): IAutoMovieRigidTransform {
  return { position: bone.worldPosition, rotation: bone.worldRotation };
}

/*
 * Where a weapon stands outside its window: beyond every body.
 */
const FAR: IAutoMovieVector3 = { x: 1e6, y: 1e6, z: 1e6 };
