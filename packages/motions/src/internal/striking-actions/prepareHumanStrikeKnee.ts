import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanKnee,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanBase,
} from "../../authoring/AutoMovieMotionHumanBase";
import {
  AutoMovieMotionHumanFrame,
} from "../../authoring/AutoMovieMotionHumanFrame";
import {
  AutoMovieMotionHumanGuard,
} from "../../authoring/AutoMovieMotionHumanGuard";
import {
  AutoMovieMotionHumanPhases,
} from "../../authoring/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanReach,
} from "../../authoring/AutoMovieMotionHumanReach";
import {
  AutoMovieMotionHumanTrunk,
} from "../../authoring/AutoMovieMotionHumanTrunk";
import {
  AutoMovieMotionHumanVariation,
} from "../../authoring/AutoMovieMotionHumanVariation";
import {
  AutoMovieMotionHumanWeapon,
} from "../../authoring/AutoMovieMotionHumanWeapon";
import {
  AutoMovieMotionHumanRefusal,
} from "../../law/AutoMovieMotionHumanRefusal";
import { STRIKING_RANGES } from "./STRIKING_RANGES";
import {
  KNEE_DELIVERY_SHARE,
} from "./prepare-human-strike-knee/KNEE_DELIVERY_SHARE";

/** Prepares a staged knee action against the admitted target. */
export function prepareHumanStrikeKnee(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKnee.IParams>,
): IAutoMovieMotionHumanPrepared {
  const p: IAutoMovieMotionHumanKnee.IParams = context.params;
  if (p.at.kind === "none")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: p.at.kind,
      reason: "a knee strike lands on something within the thigh's reach",
      fix: "aim the knee at a person, a prop or a point",
    });
  const stance: IAutoMovieMotionHumanGuard.IStance = AutoMovieMotionHumanGuard.stance(
    context,
  );
  const side: AutoMovieHumanSide = p.leg === "lead" ? stance.lead : stance.rear;
  const target: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(
    context,
    {
      target: p.at,
      facing: "entry",
    },
  );
  const kick: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.kickDelivery,
  }).value;
  const [delivery] = AutoMovieMotionHumanPhases.partition(kick, [
    KNEE_DELIVERY_SHARE,
  ]);
  const [lift, drive] = AutoMovieMotionHumanPhases.partition(
    delivery,
    [0.6, 0.4],
  );
  const phases: IAutoMovieMotionHumanPhases<
    "lift" | "drive" | "impact" | "start" | "end" | "launch" | "recovered"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lift", length: lift, event: false },
      { name: "drive", length: drive, event: false },
      {
        name: "impact",
        length: { type: "range", range: STRIKING_RANGES.kickRecoil },
      },
    ],
    names: { start: "launch", end: "recovered" },
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: {},
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanWeapon.strike(context, {
        phases,
        limb: `${side}Leg`,
        effector: { type: "knee", side },
        target,
        outcome: p.at.kind === "person" ? { type: "stop" } : { type: "land" },
        peak: STRIKING_RANGES.kickPeak,
        start: "start",
        time: "impact",
        end: "end",
      }),
      AutoMovieMotionHumanTrunk.lean(context, {
        phases,
        toward: { type: "target", target, away: true },
        angle: 10,
        start: "start",
        end: "end",
        // The fall is the window's rest after the rise, so the ramps meet
        // at the impact and fill the window exactly.
        rise: AutoMovieMotionHumanPhases.span(phases, "start", "impact"),
        fall:
          AutoMovieMotionHumanPhases.span(phases, "start", "end") -
          AutoMovieMotionHumanPhases.span(phases, "start", "impact"),
      }),
      ...(p.at.kind === "person"
        ? [
            AutoMovieMotionHumanReach.arm(context, {
              phases,
              side: "left",
              stages: [
                {
                  type: "goal",
                  goal: {
                    effector: { type: "hand", side: "left", surface: "palm" },
                    target: AutoMovieMotionHumanFrame.of(context, {
                      target: { kind: "person", subject: p.at.subject, region: "neckRight" },
                    }),
                    align: "contact",
                    track: "live",
                  },
                  start: "drive",
                  end: "impact",
                },
              ],
              start: "start",
              back: "end",
            }),
            AutoMovieMotionHumanReach.arm(context, {
              phases,
              side: "right",
              stages: [
                {
                  type: "goal",
                  goal: {
                    effector: { type: "hand", side: "right", surface: "palm" },
                    target: AutoMovieMotionHumanFrame.of(context, {
                      target: { kind: "person", subject: p.at.subject, region: "neckLeft" },
                    }),
                    align: "contact",
                    track: "live",
                  },
                  start: "drive",
                  end: "impact",
                },
              ],
              start: "start",
              back: "end",
            }),
          ]
        : [
            AutoMovieMotionHumanGuard.hold(context, {
              phases,
              start: "start",
              end: "end",
              lead: stance.lead,
            }),
          ]),
    ],
    decisive: "impact",
  });
}
