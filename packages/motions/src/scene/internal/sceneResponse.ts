import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSceneStillResponse,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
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
    base: AutoMovieMotionHumanBase.entered(context, { phases, standing: true, heldHands: "custody" }),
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

/** Hear the cue, turn the eyes and head, then hold the speaker's face. */
export function sceneResponseLook(
  context: IAutoMovieMotionHumanActionContext<
    Pick<IAutoMovieMotionHumanLook.IParams, "target">
  >,
): IAutoMovieMotionHumanPrepared {
  const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(
    context,
    context.params,
  );
  const { phases, timing }: AutoMovieMotionHumanLook.IOriented = AutoMovieMotionHumanLook.orienting(context, {
    target,
    cue: "signal",
    recruit: "head",
    hold: LOOK_HOLD,
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases, standing: true, heldHands: "custody" }),
    parts: [
      AutoMovieMotionHumanLook.at(context, {
        phases,
        target,
        recruit: "head",
        cue: "signal",
        track: "live",
        start: "turn",
        end: "end",
        fall: 0,
      }),
      timing,
    ],
    interrupts: {
      stand: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      walk: [
        {
          window: { start: 0, end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
      look: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    overlay: true,
  });
}

// The Everyday look's two-fixation dwell (Henderson 2003, Trends Cogn Sci 7:498).
const LOOK_HOLD: IAutoMovieMotionHumanVariation.IRange = {
  key: "look.hold",
  novice: 0.6,
  elite: 0.6,
  unit: "s",
  axis: "timing",
  scatter: [0.3, 0.3],
  source: {
    type: "provisional",
    missing:
      "how long a bystander's orienting gaze dwells on what drew it, from eye tracking",
  },
};
