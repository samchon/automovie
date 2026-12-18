import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { actBySide } from "../guard-pose/actBySide";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { performLayered } from "../layered-action/performLayered";
import { STRIKING_RANGES } from "./STRIKING_RANGES";
import { placeByHip } from "./placeByHip";

type Instant = IAutoMovieMotionHumanWeapon.DefencePhase | "start" | "end";

/** The head's regions, which a cover meets with the gloves. */
const HEAD: ReadonlySet<AutoMovieHumanoidRegion> = new Set<AutoMovieHumanoidRegion>([
  "crown",
  "forehead",
  "face",
  "noseBridge",
  "nose",
  "mouth",
  "chin",
  "jawLeft",
  "jawRight",
  "cheekLeft",
  "cheekRight",
  "templeLeft",
  "templeRight",
  "earLeft",
  "earRight",
  "headBack",
]);

/**
 * The shapes of the IBA coaching manual, pp. 57 to 67, which gives no measures.
 * The measures are provisional (missing: measured defence geometry by skill):
 * how far a slipped or swayed head clears the fist, how far a checking thigh
 * turns out and its knee folds, how far ahead of the region a parry meets the
 * fist, and where along the forearm a high block braces.
 */
const CLEAR: IAutoMovieMotionFrameTargetProportional.IDistance = {
  shares: { headRadius: 1, handBreadth: 0.5 },
  metres: 0.05,
};
const CLEAR_AWAY:IAutoMovieMotionFrameTargetProportional.IDistance = {
  shares: { headRadius: -1, handBreadth: -0.5 },
  metres: -0.05,
};
const CHECK_OUT: number = 24;
const CHECK_FOLD: number = 90;
const PARRY_AHEAD: number = 1;
const BLOCK_AT: number = 0.5;

const CUTS = defineHumanCuts({
  rows: [
    { target: "defend", window: { start: "contact", end: 1 }, blend: 0.1 },
    { target: "punch", window: { start: "contact", end: 1 }, blend: 0.1 },
    { target: "kick", window: { start: "contact", end: 1 }, blend: 0.1 },
    { target: "knee", window: { start: "contact", end: 1 }, blend: 0.1 },
    { target: "closeStrike", window: { start: "contact", end: 1 }, blend: 0.1 },
    { target: "footStrike", window: { start: "contact", end: 1 }, blend: 0.1 },
  ],
});

/** Meet or avoid another performer's strike on the region it aims at. */
export function playDefend(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDefend.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanDefend.IParams = context.params;
  const strike: ReturnType<typeof context.action> = context.action(p.against);
  if (!strike.success) return strike;
  const { at }: { at?: IAutoMovieMotionTarget } = strike.value.params;
  if (at?.kind !== "person" || at.subject !== context.subject)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "against",
      value: p.against,
      reason: "a defence answers a strike aimed at the defender's own body",
      fix: "name the anchor of a strike whose target is this performer",
    });
  const incoming: IAutoMovieMotionHumanSideRule = {
    type: "incoming",
    against: p.against,
  };
  return performLayered<Instant>(context, {
    family: "defend",
    decisive: "set",
    interrupts: CUTS,
    timing: {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      ...AutoMovieMotionHumanWeapon.defend({
        against: p.against,
        movement: { type: "range", range: STRIKING_RANGES.defendMovement },
        recovery: { type: "range", range: STRIKING_RANGES.punchRecovery },
        ...(p.outcome === undefined ? {} : { outcome: p.outcome }),
      }),
      names: { end: "recovered" },
    },
    body: [
      // A foot an interrupted action left in the air comes down first.
      ...(p.kind === "check"
        ? []
        : [
            AutoMovieMotionHumanStep.shuffle<Instant>({
              travel: { x: 0, y: 0, z: 0 },
              start: "start",
              end: "release",
            }),
          ]),
      ...avoid(p.kind, incoming),
    ],
    limbs: meet(p.kind, at.region, incoming),
  });
}

/** Carry the head off the strike's line. */
function avoid(
  kind: IAutoMovieMotionHumanDefend.Kind,
  incoming: IAutoMovieMotionHumanSideRule,
): readonly IAutoMovieMotionHumanOperand<Instant>[] {
  function carry(
    place: Pick<IAutoMovieMotionFrameTargetProportional, "x" | "y" | "z">,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return AutoMovieMotionHumanTrunk.head({
      goal: {
        effector: { type: "head", point: "crown" },
        target: {
          type: "proportional",
          of: { type: "site", site: "crown" },
          axes: "heading",
          ...place,
        },
      },
      lean: true,
      recourse: ["lower"],
      start: "read",
      time: "set",
      holdEnd: "release",
      end: "end",
    });
  }
  switch (kind) {
    case "slip":
      return [
        actBySide(incoming, (side) =>
          carry({ x: side === "left" ? CLEAR : CLEAR_AWAY })),
      ];
    case "sway":
      return [carry({ z: CLEAR_AWAY })];
    case "roll":
      return [carry({ y: { shares: { headRadius: -2 } } })];
    case "check":
    case "cover":
    case "elbowBlock":
    case "highBlock":
    case "parry":
    default:
      return [];
  }
}

/** Bring a glove, a forearm, an elbow or a shin where the strike arrives. */
function meet(
  kind: IAutoMovieMotionHumanDefend.Kind,
  region: AutoMovieHumanoidRegion,
  incoming: IAutoMovieMotionHumanSideRule,
): readonly IAutoMovieMotionHumanOperand<Instant>[] {
  const central: boolean = !region.endsWith("Left") && !region.endsWith("Right");
  const ribs = (side: AutoMovieHumanSide): AutoMovieHumanoidRegion =>
    side === "left" ? "ribsLeft" : "ribsRight";
  switch (kind) {
    case "cover":
      if (HEAD.has(region) && central)
        return (["left", "right"] as const).flatMap((side) => [
          arm(
            side,
            { type: "hand", side, surface: "handBack" },
            own(side === "left" ? "cheekLeft" : "cheekRight"),
          ),
          offer(`${side}Arm`),
        ]);
      return byArm(incoming, (side) =>
        HEAD.has(region)
          ? [{ type: "hand", side, surface: "handBack" }, own(region)]
          : [{ type: "elbow", side }, own(central ? ribs(side) : region)]);
    case "elbowBlock":
      return byArm(incoming, (side) => [
        { type: "elbow", side },
        own(HEAD.has(region) || central ? ribs(side) : region),
      ]);
    case "highBlock":
      return byArm(incoming, (side) => [
        { type: "forearm", side, at: BLOCK_AT },
        own(side === "left" ? "templeLeft" : "templeRight"),
      ]);
    case "parry":
      return byArm(incoming, (side) => [
        { type: "hand", side, surface: "palm" },
        {
          type: "proportional",
          of: own(region),
          y: { shares: { forearm: PARRY_AHEAD } },
        },
      ]);
    case "check":
      return [
        actBySide(incoming, (side) => {
          const yaw: number = side === "left" ? CHECK_OUT : -CHECK_OUT;
          return AutoMovieMotionHumanReach.leg({
            side,
            stages: [
              {
                type: "goal",
                goal: {
                  effector: { type: "knee", side },
                  target: placeByHip({ side, ahead: { thigh: 1 }, yaw }),
                  track: "live",
                },
                start: "set",
                end: "release",
              },
            ],
            knee: {
              type: "pole",
              target: placeByHip({
                side,
                up: { thigh: 1 },
                ahead: { thigh: 1 },
                yaw,
              }),
            },
            fold: CHECK_FOLD,
            start: "read",
            back: "end",
          });
        }),
        actBySide(incoming, (side) => offer(`${side}Leg`)),
      ];
    case "roll":
    case "slip":
    case "sway":
    default:
      return [];
  }
}

/** Bring the arm the strike comes in on to its place and stop the strike there. */
function byArm(
  incoming: IAutoMovieMotionHumanSideRule,
  place: (
    side: AutoMovieHumanSide,
  ) => readonly [IAutoMovieMotionHumanEffector, IAutoMovieMotionFrameTarget],
): readonly IAutoMovieMotionHumanOperand<Instant>[] {
  return [
    actBySide(incoming, (side) => arm(side, ...place(side))),
    actBySide(incoming, (side) => offer(`${side}Arm`)),
  ];
}

function arm(
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanEffector,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanOperand<Instant> {
  return AutoMovieMotionHumanReach.arm({
    side,
    stages: [
      {
        type: "goal",
        goal: { effector, target, align: "contact", track: "live" },
        start: "set",
        end: "release",
      },
    ],
    start: "read",
    back: "end",
  });
}

function offer(
  limb: AutoMovieHumanLimb,
): IAutoMovieMotionHumanOperand<Instant> {
  return AutoMovieMotionHumanWeapon.offer<Instant>({
    limb,
    start: "read",
    end: "release",
  });
}

function own(site: AutoMovieHumanoidRegion): IAutoMovieMotionFrameTarget {
  return { type: "site", site };
}
