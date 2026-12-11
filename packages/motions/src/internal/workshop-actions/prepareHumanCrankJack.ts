import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import type { AutoMovieMotionHumanUtensilTasks } from "../../tasks/AutoMovieMotionHumanUtensilTasks";
import { prepareWheelStrokePhases } from "./prepareWheelStrokePhases";

/** Grip the crank handle and move the jack on its declared articulation. */
export function prepareHumanCrankJack(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IJackCrank>,
): IAutoMovieMotionHumanPrepared {
  const { handle, side, angle } = context.params;
  AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
  const phases: ReturnType<typeof prepareWheelStrokePhases> =
    prepareWheelStrokePhases(context, context.params);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [AutoMovieMotionHumanGrip.drive(context, {
      phases,
      target: handle,
      effector: { type: "hand", surface: "grip", side },
      mechanism: { type: "turn", angle },
      time: "engaged",
      holdEnd: "turned",
      end: "returned",
    })],
    decisive: "turned",
    family: "crankJack",
  });
}
