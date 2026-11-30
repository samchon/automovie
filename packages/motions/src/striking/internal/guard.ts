import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGuard } from "../../authoring/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

/*
 * The fighting stance taken and held (`IAutoMovieMotionHumanGuard`): the feet
 * step to the stance's places, the root sinks and turns, the chin tucks and
 * the stance bounces (`AutoMovieMotionHumanGuard.take`), while both fists
 * close and come up to the guard (`AutoMovieMotionHumanGuard.hold`,
 * `AutoMovieMotionHumanHand.shape`). The stance sets in `SET`; the guard
 * holds for the rest of its duration.
 */
export const guard: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGuard.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "guard",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "guard", window: "anytime", blend: 0.15 },
        { target: "punch", window: "anytime", blend: 0.1 },
        { target: "kick", window: "anytime", blend: 0.1 },
        { target: "defend", window: "anytime", blend: 0.1 },
        { target: "step", window: "anytime", blend: 0.1 },
      ],
    }),
    plan: planGuard,
  });

/*
 * Seconds to step into the stance, about two of a fighter's footwork steps
 * (provisional, missing: a measured time to take a fighting stance).
 */
const SET: number = 0.6;

function planGuard(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGuard.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanGuard.IParams = context.params;
  const duration: number = Math.max(SET, p.duration ?? 1);
  const phases: IAutoMovieMotionHumanPhases<"form" | "set" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "form", length: SET, event: false },
        { name: "set", length: duration - SET },
      ],
    });
  const lead: "left" | "right" | undefined =
    p.stance === undefined ? undefined : p.stance === "orthodox" ? "left" : "right";
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanGuard.take(context, {
        phases,
        from: "start",
        to: "set",
        ...(lead === undefined ? {} : { lead }),
        ...(p.facing === undefined
          ? {}
          : { facing: AutoMovieMotionHumanFrame.of(context, { target: p.facing }) }),
      }),
      AutoMovieMotionHumanGuard.hold(context, {
        phases,
        from: "start",
        to: "end",
        ...(lead === undefined ? {} : { lead }),
        ...(p.style === undefined ? {} : { style: p.style }),
      }),
      ...(["left", "right"] as const).map(
        (side): IAutoMovieMotionHumanAuthoring.IPart =>
          AutoMovieMotionHumanHand.shape(context, { phases, side, shape: "fist", from: "start" }),
      ),
    ],
  };
}
