import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import type { AutoMovieMotionHumanSport } from "../../templates/activity/sport/AutoMovieMotionHumanSport";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { performLayered } from "../layered-action/performLayered";
import { actWithHolder } from "../prop-custody/actWithHolder";

type Instant = "start" | "address" | "ready" | "impact" | "end";

/** Close the second hand on the implement and drive its face through the ball. */
export function playImplementHit(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSport.ImplementHit>,
): ReturnType<typeof performLayered> {
  const p: AutoMovieMotionHumanSport.ImplementHit = context.params;
  function byLead(
    act: (lead: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return actWithHolder(p.tool, p.hand, act);
  }
  const effector = {
    type: "held",
    prop: p.tool,
    site: p.kind === "baseballHit" ? "strike" : "face",
  } as const;
  return performLayered<Instant>(context, {
    family: p.kind,
    decisive: "impact",
    interrupts: STAND,
    timing: {
      phases: [
        { name: "address", length: p.ready, fixed: true },
        { name: "ready", length: p.swing, fixed: true },
        { name: "impact", length: p.recovery, fixed: true },
      ],
      names: { end: "relax" },
    },
    body: [
      ...(p.lean === undefined
        ? []
        : [
            AutoMovieMotionHumanTrunk.lean<Instant>({
              start: "start",
              end: "end",
              rise: p.ready,
              fall: p.recovery,
              toward: { type: "heading", azimuth: 0 },
              angle: p.lean,
              share: "hips",
            }),
          ]),
      ...(p.kind === "golfPutt"
        ? []
        : [
            AutoMovieMotionHumanTrunk.turn<Instant>({
              start: "start",
              end: "impact",
              rise: p.ready,
              fall: p.swing,
              by: { type: "yaw", degrees: p.turn.backswing },
            }),
            AutoMovieMotionHumanTrunk.turn<Instant>({
              start: "impact",
              end: "end",
              rise: p.turn.finishAfter,
              fall: p.recovery - p.turn.finishAfter,
              by: { type: "yaw", degrees: p.turn.finish },
            }),
          ]),
    ],
    limbs: [
      byLead((lead) =>
        AutoMovieMotionHumanWeapon.strike({
          limb: `${lead}Arm`,
          effector,
          // The face looks along the authored +Y, so it meets a surface that
          // looks back at it.
          target: {
            type: "proportional",
            of: p.target,
            facing: { z: { x: 0, y: 0, z: 1 }, y: { x: 0, y: -1, z: 0 } },
          },
          outcome: { type: "land" },
          speed: p.speed,
          follow: p.follow,
          ...(p.kind === "golfPutt" ? {} : { windup: p.windup }),
          start: "start",
          time: "impact",
          end: "end",
          recourse: ["lower"],
        })),
      byLead((lead) =>
        AutoMovieMotionHumanCustody.prepareCarry({
          prop: p.tool,
          sides: [lead],
          start: "start",
          end: "end",
        })),
    ],
    effects: [
      byLead((lead) =>
        AutoMovieMotionHumanGrip.on({
          side: AutoMovieMotionHumanDominance.other(lead),
          target: { type: "site", entity: p.tool, site: p.support.site },
          freedom: p.support.freedom,
          time: "ready",
          take: false,
        })),
      byLead((lead) =>
        AutoMovieMotionHumanCustody.strike({
          prop: p.ball,
          effector,
          hand: lead,
          time: "impact",
          aim: { type: "velocity", velocity: p.velocity },
          contact: "sphere",
        })),
    ],
  });
}

const STAND: ReturnType<typeof defineHumanCuts> = defineHumanCuts({
  rows: [{ target: "stand", window: "fromRelax", blend: "deliberate" }],
});
