import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSceneStillResponse,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { STAND_SETTLE } from "../locomotion/STAND_SETTLE";
import { compileSceneResponseStill } from "./compileSceneResponseStill";

/** Hold the listener's displayed standing pose over the response window. */
export function sceneResponseStill(
  context: IAutoMovieMotionHumanActionContext<
    Pick<IAutoMovieMotionHumanSceneStillResponse, "hold">
  >,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const hold: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "hold",
    context.params.hold,
    { kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum" },
  );
  if (!hold.success) return humanValidationFailure(context, hold.errors);
  // Keep the stand's settled cue on the same clock as before.
  const settle: ReturnType<typeof AutoMovieMotionHumanPhases.fit> =
    AutoMovieMotionHumanPhases.fit(hold.value, STAND_SETTLE);
  return compileSceneResponseStill(context, {
    lengths: { settling: settle.opening, settled: settle.remaining },
  });
}
