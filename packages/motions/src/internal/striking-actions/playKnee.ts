import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKnee,
} from "@automovie/interface";

import { AutoMovieMotionHumanGuard } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";
import { CHAMBER } from "./CHAMBER";
import { STRIKING_RANGES } from "./STRIKING_RANGES";
import { holdNeck } from "./holdNeck";
import { strikeTarget } from "./strikeTarget";

const CUTS = defineHumanCuts({
  rows: [{ target: "defend", window: { start: "impact", end: 1 }, blend: 0.1 }],
});

/**
 * Drive one knee onto the target as the trunk leans away. The knee arrives when
 * a round kick's would be chambered.
 */
export function playKnee(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKnee.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanKnee.IParams = context.params;
  const target: IAutoMovieMotionFrameTarget = strikeTarget(p.at);
  return performLayered<"lift" | "drive" | "impact" | "start" | "end">(context, {
    family: "knee",
    decisive: "impact",
    interrupts: CUTS,
    timing: {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        {
          name: "lift",
          length: {
            type: "range",
            range: STRIKING_RANGES.kickDelivery,
            share: 0.6 * CHAMBER,
          },
          event: false,
        },
        {
          name: "drive",
          length: {
            type: "range",
            range: STRIKING_RANGES.kickDelivery,
            share: 0.4 * CHAMBER,
          },
          event: false,
        },
        {
          name: "impact",
          length: { type: "range", range: STRIKING_RANGES.kickRecoil },
        },
      ],
      names: { start: "launch", end: "recovered" },
    },
    body: [
      AutoMovieMotionHumanTrunk.lean<"start" | "impact" | "end">({
        toward: { type: "target", target, away: true },
        angle: 10,
        start: "start",
        end: "end",
        rise: { start: "start", end: "impact" },
        fall: { start: "impact", end: "end" },
      }),
    ],
    limbs: [
      actBySide(AutoMovieMotionHumanGuard.stance(p.leg ?? "rear"), (side) =>
        AutoMovieMotionHumanWeapon.strike({
          limb: `${side}Leg`,
          effector: { type: "knee", side },
          target,
          outcome: { type: p.at.kind === "person" ? "stop" : "land" },
          peak: STRIKING_RANGES.kneePeak,
          recourse: ["step"],
          telegraph: 0.8,
          start: "start",
          time: "impact",
          end: "end",
        })),
      p.at.kind === "person"
        ? holdNeck({
            partner: p.at.subject,
            start: "start",
            time: "drive",
            holdEnd: "impact",
            end: "end",
          })
        : AutoMovieMotionHumanGuard.hold({ start: "start", end: "end" }),
    ],
  });
}
