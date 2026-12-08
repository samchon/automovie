import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { LOOK_HOLD } from "./LOOK_HOLD";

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
  const { phases, timing }: AutoMovieMotionHumanLook.IOriented = AutoMovieMotionHumanLook.orienting(
    context,
    {
      target,
      cue: "signal",
      recruit: "head",
      hold: LOOK_HOLD,
    },
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, {
      phases,
      standing: true,
      heldHands: "custody",
    }),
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
