import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanGuard } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";
import { CHAMBER } from "./CHAMBER";
import { STRIKING_RANGES } from "./STRIKING_RANGES";
import { pivotFoot } from "./pivotFoot";
import { placeByHip } from "./placeByHip";
import { strikeAccuracy } from "./strikeAccuracy";
import { strikeTarget } from "./strikeTarget";

/**
 * The round kick's striking point, a share of the shin from the knee, and the
 * push kick's speed at contact as a share of its peak (provisional, missing: a
 * measured teep).
 */
const SHIN: number = 0.7;
const PUSH: number = 0.8;

/** The support foot's turn undone, drawn with the turn itself. */
const PIVOT_BACK: IAutoMovieMotionHumanVariation.IRange = {
  ...STRIKING_RANGES.kickPivot,
  novice: -0.55,
  elite: -0.8,
};

const CUTS = defineHumanCuts({
  rows: [
    {
      target: "kick",
      window: { start: 0, end: "chamber" },
      kind: "redirect",
      entry: 0,
    },
    { target: "defend", window: { start: "impact", end: 1 }, blend: 0.1 },
  ],
});

/**
 * Chamber one knee and kick from it. A kick redirected out of another's chamber
 * goes on with the lifted leg and lands when the first one would have.
 */
export function playKick(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKick.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanKick.IParams = context.params;
  const round: boolean = p.technique === "round";
  const kicking: IAutoMovieMotionHumanSideRule = {
    type: "lifted",
    otherwise: AutoMovieMotionHumanGuard.stance(
      p.leg ?? (round ? "rear" : "lead"),
    ),
  };
  function share(value: number): IAutoMovieMotionHumanPhases.Length {
    return {
      type: "entered",
      family: "kick",
      event: "impact",
      least: 0.12,
      share: value,
      otherwise: { type: "range", range: STRIKING_RANGES.kickDelivery },
    };
  }
  return performLayered<"lift" | "chamber" | "impact" | "start" | "end">(
    context,
    {
      family: "kick",
      decisive: "impact",
      interrupts: CUTS,
      timing: {
        ...(p.manner === undefined ? {} : { manner: p.manner }),
        phases: [
          { name: "lift", length: share(CHAMBER), event: false },
          { name: "chamber", length: share(1 - CHAMBER) },
          {
            name: "impact",
            length: { type: "range", range: STRIKING_RANGES.kickRecoil },
          },
        ],
        names: { start: "launch", end: "recovered" },
      },
      body:
        round && p.feint === undefined
          ? [
              actBySide(kicking, (side) => {
                const support: AutoMovieHumanSide =
                  side === "left" ? "right" : "left";
                return AutoMovieMotionHumanBase.footwork({
                  start: "start",
                  end: "end",
                  steps: [
                    pivotFoot({
                      side: support,
                      yaw: {
                        type: "jointTwist",
                        joint: `${support}UpperLeg`,
                        share: STRIKING_RANGES.kickPivot,
                      },
                      heel: STRIKING_RANGES.kickHeel,
                      leave: "start",
                      time: "impact",
                    }),
                    pivotFoot({
                      side: support,
                      yaw: {
                        type: "jointTwist",
                        joint: `${support}UpperLeg`,
                        share: PIVOT_BACK,
                      },
                      leave: "impact",
                      time: "end",
                    }),
                  ],
                });
              }),
            ]
          : [],
      limbs: [
        AutoMovieMotionHumanGuard.hold({ start: "start", end: "end" }),
        actBySide(kicking, (side) => {
          const knee: IAutoMovieMotionFrameTarget = placeByHip({
            side,
            ahead: { thigh: 1 },
          });
          return AutoMovieMotionHumanWeapon.strike({
            limb: `${side}Leg`,
            effector: round
              ? { type: "shin", side, at: SHIN }
              : { type: "foot", side, point: "ball" },
            target: strikeTarget(p.at),
            ...strikeAccuracy(p),
            peak: STRIKING_RANGES.kickPeak,
            ...(round
              ? {}
              : {
                  impact: PUSH,
                  bend: {
                    type: "pole",
                    target: placeByHip({
                      side,
                      up: { thigh: 1 },
                      ahead: { thigh: 1 },
                    }),
                  },
                }),
            windup: {
              target: placeByHip({
                side,
                up: { shank: round ? -SHIN : -1 },
                ahead: { thigh: 1 },
              }),
              bend: { type: "pole", target: knee },
            },
            telegraph: round ? 1 : 0.8,
            start: "start",
            time: "impact",
            end: "end",
          });
        }),
      ],
    },
  );
}
