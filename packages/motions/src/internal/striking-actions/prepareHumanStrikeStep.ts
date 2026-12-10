import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanGuard } from "../../authoring/AutoMovieMotionHumanGuard";

/** Prepares the guard's ordered footwork and its interruption windows. */
export function prepareHumanStrikeStep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStep.IParams>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...AutoMovieMotionHumanGuard.prepareStep(context),
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "step", window: "anytime", blend: 0.1 },
        { target: "guard", window: "anytime", blend: 0.15 },
        { target: "punch", window: "anytime", blend: 0.1 },
        { target: "kick", window: "anytime", blend: 0.1 },
        { target: "defend", window: "anytime", blend: 0.1 },
        { target: "knee", window: "anytime", blend: 0.1 },
        { target: "closeStrike", window: "anytime", blend: 0.1 },
        { target: "footStrike", window: "anytime", blend: 0.1 },
      ],
    }),
    family: "step",
  });
}
