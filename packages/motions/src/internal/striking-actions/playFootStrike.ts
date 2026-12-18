import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanPartFlight,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanGuard } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";
import { STRIKING_RANGES } from "./STRIKING_RANGES";
import { placeByHip } from "./placeByHip";
import { strikeTarget } from "./strikeTarget";

type Instant = "spin" | "chamber" | "hop" | "impact" | "land" | "start" | "end";

/** The body's turn on the support ball, degrees, kicking with the right leg. */
const TURN: Readonly<
  Partial<
    Record<
      IAutoMovieMotionHumanFootStrike.Technique,
      Readonly<Record<"plain" | "spun", number>>
    >
  >
> = {
  side: { plain: 90, spun: 450 },
  back: { plain: 180, spun: 540 },
};

/** A jump rises a quarter of the leg's length and kicks at the top. */
const LAUNCH: IAutoMovieMotionHumanFlightCourse = {
  type: "course",
  apex: { type: "leg-length", share: 0.25 },
};

const CUTS = defineHumanCuts({
  rows: [
    { target: "footStrike", window: { start: "impact", end: 1 }, blend: 0.12 },
    { target: "defend", window: { start: "impact", end: 1 }, blend: 0.1 },
  ],
});

/** Chamber one leg, turn on the other and bring the foot onto the target. */
export function playFootStrike(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFootStrike.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanFootStrike.IParams = context.params;
  const kicking: IAutoMovieMotionHumanSideRule =
    AutoMovieMotionHumanGuard.stance(p.leg ?? "rear");
  const turn: number | undefined = p.spin
    ? (TURN[p.technique]?.spun ?? 360)
    : TURN[p.technique]?.plain;
  const arc: IAutoMovieMotionHumanPartFlight<Instant> =
    AutoMovieMotionHumanFlight.arc({ start: "hop", end: "land", launch: LAUNCH, landing: "feet" });
  return performLayered<Instant>(context, {
    family: "footStrike",
    decisive: "impact",
    interrupts: CUTS,
    timing: {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        ...(p.spin
          ? [
              {
                name: "spin" as const,
                length: {
                  type: "range" as const,
                  range: STRIKING_RANGES.kickDelivery,
                },
                event: false,
              },
            ]
          : []),
        {
          name: "chamber",
          length: {
            type: "range",
            range:
              p.technique === "side"
                ? STRIKING_RANGES.footSide
                : STRIKING_RANGES.kickDelivery,
          },
          event: false,
        },
        ...(p.jump
          ? [
              {
                name: "hop" as const,
                length: {
                  type: "operation" as const,
                  operation: arc,
                  end: "apex",
                },
                event: false,
              },
              {
                name: "impact" as const,
                length: {
                  type: "operation" as const,
                  operation: arc,
                  start: "apex",
                },
              },
              {
                name: "land" as const,
                length: {
                  type: "range" as const,
                  range: STRIKING_RANGES.kickRecoil,
                },
                event: false,
              },
            ]
          : [
              {
                name: "impact" as const,
                length: {
                  type: "range" as const,
                  range: STRIKING_RANGES.kickRecoil,
                },
              },
            ]),
      ],
      names: { start: "launch", end: "recovered" },
    },
    body: [
      ...(turn === undefined
        ? []
        : [
            actBySide(kicking, (side) =>
              AutoMovieMotionHumanStep.shuffle<Instant>({
                travel: { x: 0, y: 0, z: 0 },
                pivot: side === "left" ? "right" : "left",
                free: true,
                turn: side === "right" ? turn : -turn,
                start: "start",
                end: "impact",
              })),
          ]),
      ...(p.jump
        ? [
            AutoMovieMotionHumanFlight.takeoff<Instant>({
              start: p.spin ? "chamber" : "start",
              time: "hop",
              feet: "both",
              launch: LAUNCH,
              arms: false,
            }),
            arc,
          ]
        : []),
    ],
    limbs: [
      AutoMovieMotionHumanGuard.hold({ start: "start", end: "end" }),
      actBySide(kicking, (side) =>
        AutoMovieMotionHumanWeapon.strike({
          limb: `${side}Leg`,
          effector: {
            type: "foot",
            side,
            point:
              p.technique === "crescent" ||
              p.technique === "stomp" ||
              p.technique === "sweep"
                ? "sole"
                : "heel",
          },
          target: strikeTarget(p.at),
          outcome: {
            type:
              p.at.kind === "person" && p.technique !== "sweep"
                ? "stop"
                : "land",
          },
          peak: STRIKING_RANGES.kickPeak,
          impact: 0.82,
          windup: {
            bend: {
              type: "pole",
              target: placeByHip({ side, ahead: { thigh: 1 } }),
            },
          },
          telegraph: 0.8,
          start: p.spin ? "chamber" : "start",
          time: "impact",
          end: "end",
        })),
    ],
  });
}
