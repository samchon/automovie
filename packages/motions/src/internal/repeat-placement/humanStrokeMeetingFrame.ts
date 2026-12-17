import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetMeeting,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanRepeatMeeting,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/**
 * The acting performer's place in a meeting stroke's shared meeting: its
 * role's contact. Refuses with `participant` (axis `stroke.meeting`) when the
 * performer takes no role in it.
 */
export function humanStrokeMeetingFrame(
  context: IAutoMovieMotionHumanActionContext,
  stroke: IAutoMovieMotionHumanRepeatMeeting,
  time: number = 0,
): IAutoMovieResult<
  IAutoMovieMotionFrameTargetMeeting,
  IAutoMovieMotionError,
  null
> {
  const places: readonly IAutoMovieMotionFrameTargetMeeting[] = Object.values(
    stroke.meeting.frames,
  );
  function played(place: IAutoMovieMotionFrameTargetMeeting): string[] {
    return place.meeting.roles.flatMap(
      ({ name, subject }: IAutoMovieMotionHumanMeeting.IShareRole): string[] =>
        name === place.role ? [subject] : [],
    );
  }
  const own: IAutoMovieMotionFrameTargetMeeting | undefined = places.find(
    (place: IAutoMovieMotionFrameTargetMeeting): boolean =>
      played(place).includes(context.subject),
  );
  if (own === undefined)
    return refuseHumanMotion({
      performer: context.subject,
      kind: "participant",
      axis: "stroke.meeting",
      value: context.subject,
      feasible: { kind: "alternatives", values: places.flatMap(played) },
      reason: `${context.subject} takes no role of the meeting`,
      fix: "repeat the stroke in the act of a performer the meeting places",
    }, context.offset + time);
  return { success: true, value: own };
}
