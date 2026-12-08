import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../authoring/index";

/** Fit both feet to their own live material sites for the full action. */
export function plants<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant | "start" | "end">,
  feet: IAutoMovieMotionHumanBase.IFeet,
  point: "sole" | "ball",
): readonly IAutoMovieMotionHumanPreparedPart[] {
  return [
    AutoMovieMotionHumanFoot.plant(context, {
      phases,
      side: "left",
      target: feet.left,
      point,
      start: "start",
      end: "end",
      track: "live",
    }),
    AutoMovieMotionHumanFoot.plant(context, {
      phases,
      side: "right",
      target: feet.right,
      point,
      start: "start",
      end: "end",
      track: "live",
    }),
  ];
}
