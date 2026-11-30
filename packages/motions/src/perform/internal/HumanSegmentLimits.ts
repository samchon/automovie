import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";

/*
 * The person an action is fitted as at a film second: the person itself, or,
 * while the action's joint limits (`IAutoMovieMotionHumanActionPlan.limits`)
 * cover that second, the person with a body whose rig carries those ranges
 * (`AutoMovieMotionHumanBody.narrow`), so every limb fit and the pose clamp
 * honour them while they fit and nothing is clamped after.
 *
 * Limits that overlap at the second intersect (the act refused any pair that
 * leaves a joint no range). The narrowed body is memoized per set of active
 * ranges, which is piecewise constant over the windows, so a window costs one
 * body; an action with no limits returns the person untouched and costs
 * nothing. The returned person is a shallow copy read at the call, so its
 * overlays, holds and layers are the person's current ones. A person whose
 * body is already the narrowed one is returned as it is.
 */
export function HumanSegmentLimits(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  seconds: number,
): IAutoMovieMotionHumanSegment.IPerson {
  const limits: readonly IAutoMovieMotionHumanAuthoring.ILimit[] | undefined =
    segment.plan.limits;
  if (limits === undefined || limits.length === 0) return person;
  const local: number = Math.min(
    segment.plan.duration,
    Math.max(0, seconds - segment.start),
  );
  const joints: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanLimits.IJoint>
  > = {};
  for (const limit of limits) {
    if (local < limit.from || local > limit.to) continue;
    for (const [bone, joint] of Object.entries(limit.joints) as [
      AutoMovieHumanoidBone,
      IAutoMovieMotionHumanLimits.IJoint,
    ][]) {
      const was: IAutoMovieMotionHumanLimits.IJoint | undefined = joints[bone];
      joints[bone] =
        was === undefined
          ? joint
          : {
              flexion: both(was.flexion, joint.flexion),
              abduction: both(was.abduction, joint.abduction),
              twist: both(was.twist, joint.twist),
            };
    }
  }
  const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.narrow(
    person.performer.body,
    joints,
  );
  return body === person.performer.body
    ? person
    : { ...person, performer: { ...person.performer, body } };
}

/*
 * Two ranges of one axis at once: their intersection.
 */
function both(
  a: IAutoMovieMotionHumanLimits.IRange,
  b: IAutoMovieMotionHumanLimits.IRange,
): IAutoMovieMotionHumanLimits.IRange {
  return {
    minimum: Math.max(a.minimum, b.minimum),
    maximum: Math.min(a.maximum, b.maximum),
  };
}
