import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanBase,
} from "../../authoring/AutoMovieMotionHumanBase";
import {
  AutoMovieMotionHumanCut,
} from "../../authoring/AutoMovieMotionHumanCut";
import {
  AutoMovieMotionHumanFrame,
} from "../../authoring/AutoMovieMotionHumanFrame";
import {
  AutoMovieMotionHumanGuard,
} from "../../authoring/AutoMovieMotionHumanGuard";
import {
  AutoMovieMotionHumanHand,
} from "../../authoring/AutoMovieMotionHumanHand";
import {
  AutoMovieMotionHumanPhases,
} from "../../authoring/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanRefusal,
} from "../../law/AutoMovieMotionHumanRefusal";
import { GUARD_FORM } from "./prepare-human-strike-guard/GUARD_FORM";

/** Takes the stance, then holds its guard through the authored window. */
export function prepareHumanStrikeGuard(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGuard.IParams>,
): IAutoMovieMotionHumanPrepared {
  const p: IAutoMovieMotionHumanGuard.IParams = context.params;
  const duration: number = AutoMovieMotionHumanRefusal.Bound.least(
    "duration",
    p.duration ?? 1,
    GUARD_FORM,
    "s",
  );
  const lead: AutoMovieHumanSide | undefined =
    p.stance === undefined
      ? undefined
      : p.stance === "orthodox"
        ? "left"
        : "right";
  const phases: IAutoMovieMotionHumanPhases<"form" | "set" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        { name: "form", length: GUARD_FORM, event: false },
        {
          name: "set",
          length: AutoMovieMotionHumanPhases.fit(duration, GUARD_FORM).remaining,
        },
      ],
    });
  const stance: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanGuard.take(context, {
      phases,
      start: "start",
      end: "set",
      ...(lead === undefined ? {} : { lead }),
      ...(p.facing === undefined
        ? {}
        : { facing: AutoMovieMotionHumanFrame.of(context, { target: p.facing }) }),
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "guard", window: "anytime", blend: 0.15 },
        { target: "punch", window: "anytime", blend: 0.1 },
        { target: "kick", window: "anytime", blend: 0.1 },
        { target: "defend", window: "anytime", blend: 0.1 },
        { target: "step", window: "anytime", blend: 0.1 },
        { target: "knee", window: "anytime", blend: 0.1 },
        { target: "closeStrike", window: "anytime", blend: 0.1 },
        { target: "footStrike", window: "anytime", blend: 0.1 },
      ],
    }),
    family: "guard",
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      stance,
      AutoMovieMotionHumanGuard.hold(
        AutoMovieMotionHumanAuthoring.over(context, [stance]),
        {
          phases,
          start: "start",
          ready: "set",
          end: "end",
          ...(lead === undefined ? {} : { lead }),
          ...(p.style === undefined ? {} : { style: p.style }),
        },
      ),
      AutoMovieMotionHumanHand.shape(context, {
        phases,
        side: "left",
        shape: "fist",
        start: "start",
      }),
      AutoMovieMotionHumanHand.shape(context, {
        phases,
        side: "right",
        shape: "fist",
        start: "start",
      }),
    ],
  });
}
