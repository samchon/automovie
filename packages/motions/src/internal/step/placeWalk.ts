import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import type { IPlannedWalk } from "../walk-footprints/IPlannedWalk";
import { prepareHumanWalk } from "../walk-step-schedule/prepareHumanWalk";

/**
 * Places a prepared walk in its locomotion window over the entered pose.
 *
 * Refuses a window that ends before the walk arrives.
 */
export function placeWalk<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  plan: IPlannedWalk["plan"],
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
  window: IAutoMovieMotionHumanStep.ILocomoteWindow<Instant>,
  start: number,
): IAutoMovieMotionHumanPreparedPart {
  const end: number = window.phases.time(window.end);
  const arrival: number = start + plan.end;
  if (end < arrival)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: end,
      feasible: {
        kind: "range",
        minimum: arrival,
        maximum: null,
        unit: "s",
      },
      reason: `the walk takes ${plan.end} s from ${start} s, and its window ends at ${end} s`,
      fix: "end the window later, by the walk's prepared duration",
    });
  const entered: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases: window.phases });
  return joinHumanParts([
    {
      ...entered,
      // The entered arms and fingers are the walk's fallback pose.
      tracks: entered.tracks.map(
        (track): IAutoMovieMotionHumanPreparedTrack => {
          if (track.type !== "joint") return track;
          const channel: ReturnType<typeof motionHumanChannel> = motionHumanChannel(track.bone);
          return channel.endsWith("Arm") || channel.endsWith("Hand")
            ? { ...track, driven: false }
            : track;
        },
      ),
      contacts: entered.contacts.filter(
        (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
          contact.part !== "leftFoot" && contact.part !== "rightFoot",
      ),
    },
    prepareHumanWalk(context, plan, props, start, window.phases.end),
  ]);
}
