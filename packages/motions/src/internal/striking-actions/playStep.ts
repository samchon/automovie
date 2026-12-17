import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartFreeHand,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanGuard } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";

type Instant = "lift" | "follow" | "rest" | "start" | "end";

const CUTS = defineHumanCuts({
  rows: [
    { target: "step", window: "anytime", blend: 0.1 },
    { target: "guard", window: "anytime", blend: 0.15 },
    { target: "punch", window: "anytime", blend: 0.1 },
    { target: "kick", window: "anytime", blend: 0.1 },
    { target: "defend", window: "anytime", blend: 0.1 },
    { target: "knee", window: "anytime", blend: 0.1 },
    { target: "closeStrike", window: "anytime", blend: 0.1 },
    { target: "footStrike", window: "anytime", blend: 0.1 },
  ],
});

/** Step, turn or change the lead in the fighting stance behind the guard. */
export function playStep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStep.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanStep.IParams = context.params;
  const count: number = p.steps ?? 1;
  const turns: boolean = p.turn !== undefined && p.turn !== 0;
  const inPlace: boolean =
    p.length === undefined && (turns || p.lead !== undefined);
  function shuffle(
    pivot?: "left" | "right",
  ): IAutoMovieMotionHumanOperand<Instant> {
    return AutoMovieMotionHumanStep.shuffle<Instant>({
      travel: inPlace
        ? { x: 0, y: 0, z: 0 }
        : {
            type: "stance",
            direction: p.direction,
            ...(p.length === undefined ? {} : { length: p.length }),
          },
      ...(p.turn === undefined ? {} : { turn: p.turn / count }),
      ...(p.lead === undefined ? {} : { lead: p.lead }),
      ...(pivot === undefined ? {} : { pivot }),
      count,
      start: "start",
      end: "follow",
      follow: {
        type: "step",
        start: "follow",
        end: count === 1 ? "end" : "rest",
      },
    });
  }
  return performLayered<Instant>(context, {
    family: "step",
    interrupts: CUTS,
    timing: {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        {
          name: "lift",
          length: { type: "default", key: "step.period", share: 0.5 },
          event: false,
        },
        {
          name: "follow",
          length: { type: "default", key: "step.period", share: 0.5 },
          event: false,
        },
        ...(count === 1
          ? []
          : [
              {
                name: "rest" as const,
                length: {
                  type: "default" as const,
                  key: "step.period" as const,
                  share: count - 1,
                },
                event: false,
              },
            ]),
      ],
    },
    body: [
      turns && inPlace && p.lead === undefined
        ? actBySide(AutoMovieMotionHumanGuard.stance("lead"), shuffle)
        : shuffle(),
    ],
    // A hand that carries a prop keeps it and stays out of the guard.
    limbs: (["left", "right"] as const).map(
      (hand): IAutoMovieMotionHumanPartFreeHand<Instant> => ({
        type: "freeHand",
        side: hand,
        operation: AutoMovieMotionHumanGuard.hold({
          start: "start",
          end: "end",
          hand,
          ...(p.lead === undefined ? {} : { lead: p.lead }),
          ...(p.guard === undefined ? {} : { style: p.guard }),
        }),
      })),
  });
}
