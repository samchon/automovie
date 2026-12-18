import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanWeapon,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanGuard } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";
import { STRIKING_RANGES } from "./STRIKING_RANGES";
import { holdNeck } from "./holdNeck";
import { strikeTarget } from "./strikeTarget";

/** The trunk's turn behind each elbow, degrees, thrown with the right rear arm. */
const TURN: Readonly<
  Partial<
    Record<
      IAutoMovieMotionHumanCloseStrike.Technique,
      Readonly<Record<IAutoMovieMotionHumanCloseStrike.Arm, number>>
    >
  >
> = {
  horizontalElbow: { rear: 50, lead: -40 },
  risingElbow: { rear: 30, lead: -24 },
  descendingElbow: { rear: 20, lead: -16 },
};

const CUTS = defineHumanCuts({
  rows: [
    { target: "closeStrike", window: { start: "impact", end: 1 }, blend: 0.12 },
    { target: "punch", window: { start: "impact", end: 1 }, blend: 0.12 },
    { target: "defend", window: { start: "impact", end: 1 }, blend: 0.1 },
  ],
});

/** Drive an elbow, a turning fist or the forehead onto the target. */
export function playCloseStrike(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCloseStrike.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanCloseStrike.IParams = context.params;
  const arm: IAutoMovieMotionHumanCloseStrike.Arm = p.arm ?? "rear";
  const striking: IAutoMovieMotionHumanSideRule =
    AutoMovieMotionHumanGuard.stance(arm);
  const spinning: boolean =
    p.technique === "spinningElbow" || p.technique === "spinningBackfist";
  const turn: number | undefined = TURN[p.technique]?.[arm];
  const strike: Pick<
    IAutoMovieMotionHumanWeapon.IStrike<"drive" | "impact" | "start" | "end">,
    "target" | "outcome" | "telegraph" | "time" | "end"
  > = {
    target: strikeTarget(p.at),
    outcome:
      p.feint !== undefined
        ? { type: "feint", share: p.feint }
        : p.at.kind === "person" && p.technique !== "headbutt"
          ? { type: "stop" }
          : { type: "land" },
    telegraph: 0.8,
    time: "impact",
    end: "end",
  };
  function share(value: number): IAutoMovieMotionHumanPhases.Length {
    return { type: "range", range: STRIKING_RANGES.punchDelivery, share: value };
  }
  return performLayered<
    "turn" | "take" | "drive" | "impact" | "hold" | "start" | "end"
  >(context, {
    family: "closeStrike",
    decisive: "impact",
    interrupts: CUTS,
    timing: {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        ...(spinning
          ? [
              { name: "turn" as const, length: share(4 / 3), event: false },
              { name: "drive" as const, length: share(2 / 3), event: false },
            ]
          : [
              { name: "take" as const, length: share(0.5), event: false },
              { name: "drive" as const, length: share(0.5), event: false },
            ]),
        {
          name: "impact",
          length: {
            type: "range",
            range: STRIKING_RANGES.punchRecovery,
            share: 0.4,
          },
        },
        {
          name: "hold",
          length: {
            type: "range",
            range: STRIKING_RANGES.punchRecovery,
            share: 0.6,
          },
          event: false,
        },
      ],
      names: { start: "launch", end: "recovered" },
    },
    body: [
      ...(spinning
        ? [
            actBySide(AutoMovieMotionHumanGuard.stance("lead"), (lead) =>
              AutoMovieMotionHumanStep.shuffle<"start" | "impact">({
                travel: { x: 0, y: 0, z: 0 },
                pivot: lead,
                turn: lead === "right" ? 360 : -360,
                start: "start",
                end: "impact",
              })),
          ]
        : []),
      ...(turn === undefined
        ? []
        : [
            actBySide(AutoMovieMotionHumanGuard.stance("rear"), (rear) =>
              AutoMovieMotionHumanTrunk.turn<"start" | "impact" | "end">({
                by: { type: "yaw", degrees: rear === "right" ? turn : -turn },
                start: "start",
                end: "end",
                rise: { start: "start", end: "impact" },
                fall: { start: "impact", end: "end" },
              })),
          ]),
    ],
    limbs:
      p.technique === "headbutt"
        ? [
            AutoMovieMotionHumanWeapon.strike({
              ...strike,
              effector: { type: "head", point: "forehead" },
              recourse: ["step"],
              start: "drive",
            }),
            ...(p.at.kind === "person"
              ? [
                  holdNeck({
                    partner: p.at.subject,
                    start: "start",
                    time: "drive",
                    holdEnd: "hold",
                    end: "end",
                  }),
                ]
              : []),
          ]
        : [
            AutoMovieMotionHumanGuard.hold({
              start: "start",
              end: "end",
              hand: arm === "lead" ? "rear" : "lead",
            }),
            ...(spinning
              ? [
                  AutoMovieMotionHumanGuard.hold({
                    start: "start",
                    end: "drive",
                    hand: arm,
                  }),
                ]
              : []),
            actBySide(striking, (side) =>
              AutoMovieMotionHumanWeapon.strike({
                ...strike,
                limb: `${side}Arm`,
                effector:
                  p.technique === "spinningBackfist"
                    ? { type: "hand", side, surface: "handBack" }
                    : { type: "elbow", side },
                bend:
                  p.technique === "spinningBackfist"
                    ? { type: "strain" }
                    : { type: "preset", preset: "folded" },
                peak: STRIKING_RANGES.punchPeak,
                start: spinning ? "drive" : "start",
              })),
          ],
  });
}
