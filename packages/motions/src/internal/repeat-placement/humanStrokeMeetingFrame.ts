import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRepeatMeeting,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * The acting performer's contact frame in a meeting stroke's shared
 * meeting: its role's frame, world. Refuses with `participant` (axis
 * `stroke.meeting`) when the performer takes no role in it.
 */
export function humanStrokeMeetingFrame(
  context: IAutoMovieMotionHumanActionContext,
  stroke: IAutoMovieMotionHumanRepeatMeeting,
): IAutoMovieRigidTransform {
  const role = stroke.meeting.meeting.roles.find(
    (r): boolean => r.subject === context.subject,
  );
  const frame: IAutoMovieRigidTransform | undefined =
    role === undefined ? undefined : stroke.meeting.frames[role.name];
  if (frame === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "stroke.meeting",
      value: context.subject,
      feasible: {
        kind: "alternatives",
        values: stroke.meeting.meeting.roles.map((r) => r.subject),
      },
      reason: `${context.subject} takes no role with a contact in the ${stroke.meeting.meeting.kind} meeting`,
      fix: "repeat the stroke in the act of a performer the meeting places",
    });
  return frame;
}
