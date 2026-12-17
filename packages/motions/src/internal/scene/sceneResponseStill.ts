import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSceneStillResponse,
} from "@automovie/interface";

import { STAND_SETTLE } from "../locomotion/STAND_SETTLE";
import { SCENE_RESPONSE_STILL } from "./SCENE_RESPONSE_STILL";

/** Hold the listener's displayed standing pose over the response window. */
export function sceneResponseStill(
  context: IAutoMovieMotionHumanActionContext<
    Pick<IAutoMovieMotionHumanSceneStillResponse, "hold">
  >,
): ReturnType<typeof SCENE_RESPONSE_STILL> {
  const { hold }: Pick<IAutoMovieMotionHumanSceneStillResponse, "hold"> =
    context.params;
  return SCENE_RESPONSE_STILL(context, {
    timing: {
      phases: [
        {
          name: "settling",
          length: { type: "split", of: hold, lead: STAND_SETTLE, take: "lead" },
          fixed: true,
          event: false,
        },
        { name: "settled", length: { type: "at", time: hold } },
      ],
    },
  });
}
