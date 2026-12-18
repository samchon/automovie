import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLook,
} from "@automovie/interface";

import { declareDrawnLook } from "../everyday/declareDrawnLook";
import { SCENE_RESPONSE_LOOK } from "./SCENE_RESPONSE_LOOK";

/** Hear the cue, turn the eyes and head, then dwell on the speaker's face. */
export function sceneResponseLook(
  context: IAutoMovieMotionHumanActionContext<
    Pick<IAutoMovieMotionHumanLook.IParams, "target">
  >,
): ReturnType<typeof SCENE_RESPONSE_LOOK> {
  const { clock, operation }: ReturnType<typeof declareDrawnLook> =
    declareDrawnLook({
      target: context.params.target,
      cue: "signal",
      recruit: "head",
    });
  return SCENE_RESPONSE_LOOK(context, { timing: clock, operands: [operation] });
}
