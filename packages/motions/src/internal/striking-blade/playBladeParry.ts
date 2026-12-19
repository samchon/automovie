import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSwordParry,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { byAgainst } from "../layered-action/byAgainst";
import type { ILayeredAction } from "../layered-action/ILayeredAction";
import type { LayeredBySide } from "../layered-action/LayeredBySide";
import type { performLayered } from "../layered-action/performLayered";
import { performSided } from "../layered-action/performSided";
import { bladeHand } from "./bladeHand";
import { bladePoint } from "./bladePoint";
import { bladeSupport } from "./bladeSupport";
import { readBladeCuts } from "./readBladeCuts";

type Instant = "waits" | "strokeStart" | "stroke" | "relax" | "start" | "end";

/**
 * A parry receives on the middle of its own forte and meets the middle of the
 * other blade's foible (Angelo 1763, The School of Fencing: the blade's thirds).
 */
const FORTE: number = 1 / 6;
const FOIBLE: number = 5 / 6;

/**
 * Bring the strong of the blade across an incoming blade where its attack stops,
 * or close a line as a drill. A taken blade is carried aside, clear of the body.
 */
export function playBladeParry(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwordParry.IParry>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanSwordParry.IParry = context.params;
  const { against }: IAutoMovieMotionHumanSwordParry.IParry = p;
  return performSided<Instant>(context, bladeHand(p), (side): LayeredBySide<Instant> =>
    against === undefined
      ? parry(p, side, undefined, false)
      : byAgainst({ type: "wields", against }, (wields) =>
          byAgainst({ type: "takes", against }, (taken) =>
            parry(p, side, wields ? against : undefined, taken))));
}

/**
 * The parry for a side: meeting the blade the `wielding` action wields, or
 * closing the line without one, and carrying a taken blade aside.
 */
function parry(
  p: IAutoMovieMotionHumanSwordParry.IParry,
  side: AutoMovieHumanSide,
  wielding: string | undefined,
  taken: boolean,
): ILayeredAction<Instant> {
  const line: IAutoMovieMotionHumanSwordParry.Opening = p.line ?? "highOutside";
  const holds: boolean = p.hold !== undefined && p.hold > 0;
  const left: boolean = line.endsWith("Outside") === (side === "left");
  const facing = {
    z: { x: 0, y: line.startsWith("high") ? 1 : -1, z: 0 },
    y: { x: left ? 1 : -1, y: 0, z: 0 },
  };
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: `${side}UpperArm`,
  };
  // The hand of a drill keeps the guard's height and distance, the upper arm
  // hanging and the forearm level, and goes to the trunk's edge on the line.
  const meeting: IAutoMovieMotionFrameTarget =
    wielding === undefined
      ? {
          type: "proportional",
          of: { type: "root" },
          axes: "heading",
          x: { shares: { chestBreadth: left ? 0.5 : -0.5 } },
          y: { from: shoulder, shares: { upperArm: -1 } },
          z: { from: shoulder, shares: { forearm: 1 } },
          facing,
        }
      : {
          type: "proportional",
          of: { type: "against", against: wielding, part: "wielded", share: FOIBLE },
          facing,
        };
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: bladePoint(p, wielding === undefined ? 0 : FORTE, side),
    target: meeting,
    align: "frame",
    track: "live",
  };
  const travel: IAutoMovieMotionHumanPhases.Length = {
    type: "transport",
    reach: {
      type: "effector",
      limb: `${side}Arm`,
      side,
      target: meeting,
      effector: goal.effector,
    },
  };
  const arm: IAutoMovieMotionHumanOperand<Instant> = AutoMovieMotionHumanReach.arm<Instant>({
    side,
    stages: [
      { type: "goal", goal, start: "stroke" },
      ...(taken
        ? [
            {
              type: "goal" as const,
              goal: {
                ...goal,
                target: {
                  type: "proportional" as const,
                  of: { type: "root" as const },
                  axes: "heading" as const,
                  x: {
                    shares: {
                      shoulderHalfWidth: left ? 1 : -1,
                      upperArmRadius: left ? 1 : -1,
                    },
                  },
                  y: { from: shoulder, shares: { upperArm: -1 } },
                  z: { from: shoulder, shares: { forearm: 1 } },
                  facing,
                },
              },
              start: "relax" as const,
            },
          ]
        : []),
    ],
    start: p.against === undefined ? "start" : "strokeStart",
    back: "end",
  });
  return {
    family: "swordParry",
    decisive: "stroke",
    interrupts: readBladeCuts("stroke"),
    timing: {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        ...(p.against === undefined
          ? []
          : [
              {
                name: "waits" as const,
                length: {
                  type: "until" as const,
                  against: p.against,
                  before: travel,
                },
                event: false,
                fixed: true,
              },
            ]),
        { name: "strokeStart", length: travel },
        ...(holds
          ? [{ name: "stroke" as const, length: p.hold!, still: true }]
          : taken
            ? [{ name: "stroke" as const, length: travel }]
            : []),
        { name: holds || taken ? "relax" : "stroke", length: travel },
      ],
    },
    limbs: [arm, ...bladeSupport(p, side, "start", "stroke")],
  };
}
