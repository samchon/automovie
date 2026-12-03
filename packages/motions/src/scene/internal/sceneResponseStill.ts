import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSceneStillResponse,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { STAND_SETTLE } from "../../compose/locomotion/STAND_SETTLE";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Hold the listener's displayed standing pose over the response window. */
export function sceneResponseStill(
  context: IAutoMovieMotionHumanActionContext<
    Pick<IAutoMovieMotionHumanSceneStillResponse, "hold">
  >,
): IAutoMovieMotionHumanPrepared {
  const hold: number = AutoMovieMotionHumanRefusal.Bound.above(
    "hold",
    context.params.hold,
    0,
    "s",
  );
  // Keep the stand's settled cue on the same clock as before.
  const settle: ReturnType<typeof AutoMovieMotionHumanPhases.fit> =
    AutoMovieMotionHumanPhases.fit(hold, STAND_SETTLE);
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "settling", length: settle.opening, fixed: true, event: false },
        { name: "settled", length: settle.remaining, fixed: true },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, {
      phases,
      standing: true,
      heldHands: "custody",
    }),
    parts: [],
    interrupts: {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    yields: [
      "head",
      "leftHand",
      "rightHand",
      "leftArm",
      "rightArm",
      "trunkTurn",
    ],
  });
}
