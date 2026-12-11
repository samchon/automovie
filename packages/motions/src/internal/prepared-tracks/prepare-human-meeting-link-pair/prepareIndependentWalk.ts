import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareNativeStepFollow } from "../../secondary-follow/prepareNativeStepFollow";
import type { IPlacedWalk } from "./IPlacedWalk";
import { unsupported } from "./unsupported";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/** Admit each native gait on its own rig and align their footfalls. */
export function prepareIndependentWalk(props: {
  leader: IAutoMovieMotionHumanActionContext;
  follower: IAutoMovieMotionHumanActionContext;
  placed: IPlacedWalk;
  walk: IAutoMovieMotionHumanPreparedPart;
  opening: number;
  release: number;
  start: number;
  end: number;
  delay: number;
  followerEnd: number;
}): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { leader, follower, placed, walk, opening, release, start, end, delay, followerEnd } = props;
  const headingGap: number = AutoMovieEngineQuaternion.angle(
    humanPostureHeading(leader.entry.posture),
    humanPostureHeading(follower.entry.posture),
  );
  if (headingGap > AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * AutoMovieEngineQuaternion.DEG2RAD)
    return unsupported(follower, "the two native walks must advance in the same direction");
  const leading = prepareNativeStepFollow(leader, {
    anchor: "meeting.link.leader.walk",
    source: placed,
    start: opening,
    delay: 0,
    holdEnd: release,
    actionEnd: placed.motion.end,
  });
  if (!leading.success) return leading;
  const following = prepareNativeStepFollow(follower, {
    anchor: "meeting.link.follower.walk",
    start,
    delay,
    holdEnd: end,
    actionEnd: followerEnd,
    source: {
      subject: follower.subject,
      motion: { ...walk, end: followerEnd, interrupts: {} },
      offset: follower.offset,
      entryTime: follower.offset,
      end: follower.offset + followerEnd,
    },
  });
  if (!following.success) return following;
  const first = leading.value.events;
  const second = following.value.events;
  if (first.length !== second.length || first.some(({ name, time }, i): boolean => {
    const event = second[i]!;
    const expected: number = time - opening + start;
    // The native keys use different additions around their two clock origins.
    const roundoff: number = 4 * Number.EPSILON * Math.max(1, Math.abs(expected), Math.abs(opening));
    return name !== event.name || Math.abs(expected - event.time) > roundoff;
  }))
    return refuseHumanMotion({
      kind: "parameter", axis: "follower.walk", value: follower.subject,
      reason: "the two native walks have different toe-off or heel-strike schedules",
      fix: "plan the follower's walk with the leader's lead foot and entrain it to the leader's walk",
    });
  return { ...following, value: following.value.place() };
}
