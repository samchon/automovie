import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanInstrumentStroke,
} from "../../authoring";
import { PERCUSSION_STROKE_HEIGHT } from "./PERCUSSION_STROKE_HEIGHT";

/** Compose the full stick stroke with the entering grip still held. */
export function prepareHumanPercussionStroke(
  context: IAutoMovieMotionHumanActionContext,
  hand: AutoMovieHumanSide,
  stick: string,
  prop: string,
  site: "edge" | "head",
  axis: "cymbal" | "drum",
): IAutoMovieMotionHumanPrepared {
  const { phases, arm }: AutoMovieMotionHumanInstrumentStroke.IStickStrokePlan =
    AutoMovieMotionHumanInstrumentStroke.stickStroke(context, {
      hand,
      stick,
      prop,
      site,
      axis,
      height: PERCUSSION_STROKE_HEIGHT,
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      arm,
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: stick,
        sides: [hand],
        start: "start",
        end: "end",
      }),
    ],
    decisive: "contact1",
  });
}
