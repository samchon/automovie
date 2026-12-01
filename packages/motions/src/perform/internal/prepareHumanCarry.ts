import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { HumanSegmentClock } from "./HumanSegmentClock";
import { humanMotionChannels } from "./humanMotionChannels";
import { prepareHeldJoints } from "./prepareHeldJoints";
import { prepareHumanRamp } from "./prepareHumanRamp";

/*
 * The joint tracks of the hands that carry a prop through an action that does
 * not drive them: the holding arm and its digits as the action that took hold
 * left them, so the grasp and the arm's configuration ride the trunk. An
 * object attached to a link keeps the joints of its grasp in the same way
 * (moveit_msgs `AttachedCollisionObject.detach_posture` and
 * `Grasp.grasp_posture`).
 */
export function prepareHumanCarry(
  holds: readonly IAutoMovieMotionHumanSegment.IHeld[],
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanPreparedJoint[] {
  const written: readonly AutoMovieMotionHumanChannel[] = humanMotionChannels(
    segment.motion,
  );
  return holds.flatMap(
    (
      held: IAutoMovieMotionHumanSegment.IHeld,
    ): IAutoMovieMotionHumanPreparedJoint[] => {
      const channels: readonly AutoMovieMotionHumanChannel[] = carried(
        held.side,
      ).filter(
        (channel: AutoMovieMotionHumanChannel): boolean =>
          !written.includes(channel),
      );
      const from: number = Math.max(
        held.source === undefined
          ? -Infinity
          : Math.max(held.from, held.source.end),
        segment.entryTime,
      );
      const to: number =
        held.riding === true ? held.until + HumanSegmentClock.FADE : Infinity;
      if (
        held.carry === undefined ||
        held.source?.entry === segment.entry ||
        held.until <= segment.entryTime ||
        (held.source !== undefined && held.source.entry > segment.entry)
      )
        return [];
      const joints: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const bone of Object.keys(held.carry) as AutoMovieHumanoidBone[])
        if (channels.includes(motionHumanChannel(bone)))
          joints[bone] = held.carry[bone]!;
      return prepareHeldJoints({
        from,
        to,
        joints,
        ...(to === Infinity
          ? {}
          : { weight: prepareHumanRamp(-Infinity, to, HumanSegmentClock.FADE) }),
      });
    },
  );
}

/*
 * The channels that carry a hand's prop.
 */
function carried(side: AutoMovieHumanSide): AutoMovieMotionHumanChannel[] {
  return [`${side}Arm`, `${side}Hand`];
}
