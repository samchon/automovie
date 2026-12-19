import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordParry,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { actWithHand } from "../guard-pose/actWithHand";
import { performLayered } from "../layered-action/performLayered";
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
  const attack: ReturnType<typeof context.action> | undefined =
    p.against === undefined ? undefined : context.action(p.against);
  if (attack?.success === false) return attack;
  const theirs: IAutoMovieMotionHumanSword.IAttack | undefined =
    attack?.value.params;
  const line: IAutoMovieMotionHumanSwordParry.Opening = p.line ?? "highOutside";
  const hand: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule =
    bladeHand(p);
  const plans: Readonly<Record<AutoMovieHumanSide, ReturnType<typeof plan>>> =
    { left: plan("left"), right: plan("right") };
  /** The parry's place, its arm and its travel for one blade hand. */
  function plan(side: AutoMovieHumanSide): {
    travel: IAutoMovieMotionHumanPhases.Length;
    arm: IAutoMovieMotionHumanOperand<Instant>;
  } {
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
      theirs?.blade === undefined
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
            of: {
              type: "between",
              a: { type: "site", entity: theirs.blade, site: "grip" },
              b: {
                type: "site",
                entity: theirs.blade,
                site: theirs.tip ?? "point",
              },
              share: FOIBLE,
              axes: "root",
            },
            facing,
          };
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector: bladePoint(p, theirs?.blade === undefined ? 0 : FORTE, side),
      target: meeting,
      align: "frame",
      track: "live",
    };
    return {
      travel: {
        type: "transport",
        reach: {
          type: "effector",
          limb: `${side}Arm`,
          side,
          target: meeting,
          effector: goal.effector,
        },
      },
      arm: AutoMovieMotionHumanReach.arm<Instant>({
        side,
        stages: [
          { type: "goal", goal, start: "stroke" },
          ...(theirs?.taken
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
      }),
    };
  }
  const travel: IAutoMovieMotionHumanPhases.Length =
    typeof hand === "string"
      ? plans[hand].travel
      : {
          type: "sided",
          by: hand,
          left: plans.left.travel,
          right: plans.right.travel,
        };
  const holds: boolean = p.hold !== undefined && p.hold > 0;
  return performLayered<Instant>(context, {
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
          : theirs?.taken
            ? [{ name: "stroke" as const, length: travel }]
            : []),
        { name: holds || theirs?.taken ? "relax" : "stroke", length: travel },
      ],
    },
    limbs: [
      actWithHand(hand, (side) => plans[side].arm),
      ...bladeSupport(p, "start", "stroke"),
    ],
  });
}
