import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgainst,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanWeapon,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { byAgainst } from "../layered-action/byAgainst";
import type { ILayeredAction } from "../layered-action/ILayeredAction";
import type { LayeredBySide } from "../layered-action/LayeredBySide";
import type { performLayered } from "../layered-action/performLayered";
import { performSided } from "../layered-action/performSided";
import { STRIKING_RANGES } from "./STRIKING_RANGES";
import { placeByHip } from "./placeByHip";

type Instant = IAutoMovieMotionHumanWeapon.DefencePhase | "start" | "end";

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

/**
 * Meet or avoid another performer's strike on the region it aims at, on the
 * side it comes in on; a strike that aims at nothing of the defender is
 * refused as the side is read.
 */
export function playDefend(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDefend.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanDefend.IParams = context.params;
  const head: IAutoMovieMotionHumanAgainst.IStrikes = {
    type: "strikes",
    against: p.against,
    region: "head",
  };
  return performSided<Instant>(
    context,
    { type: "incoming", against: p.against },
    (side): LayeredBySide<Instant> =>
      p.kind === "cover" || p.kind === "elbowBlock"
        ? byAgainst(head, (onHead) =>
            byAgainst({ ...head, region: "median" }, (central) =>
              defend(p, side, onHead, central)))
        : defend(p, side, false, false),
  );
}

/**
 * The defence on the incoming side, for a strike that lands on the head or
 * not, and on a region with no side or not.
 */
function defend(
  p: IAutoMovieMotionHumanDefend.IParams,
  side: AutoMovieHumanSide,
  onHead: boolean,
  central: boolean,
): ILayeredAction<Instant> {
  return {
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
      ...avoid(p.kind, side),
    ],
    limbs: meet(
      p.kind,
      side,
      { type: "against", against: p.against, part: "struck" },
      onHead,
      central,
    ),
  };
}

/** Carry the head off the strike's line. */
function avoid(
  kind: IAutoMovieMotionHumanDefend.Kind,
  side: AutoMovieHumanSide,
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
      return [carry({ x: side === "left" ? CLEAR : CLEAR_AWAY })];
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
  side: AutoMovieHumanSide,
  struck: IAutoMovieMotionFrameTarget,
  onHead: boolean,
  central: boolean,
): readonly IAutoMovieMotionHumanOperand<Instant>[] {
  const ribs: IAutoMovieMotionFrameTarget = own(side === "left" ? "ribsLeft" : "ribsRight");
  switch (kind) {
    case "cover":
      if (onHead && central)
        return (["left", "right"] as const).flatMap((hand) => [
          arm(
            hand,
            { type: "hand", side: hand, surface: "handBack" },
            own(hand === "left" ? "cheekLeft" : "cheekRight"),
          ),
          offer(`${hand}Arm`),
        ]);
      return byArm(
        side,
        onHead
          ? { type: "hand", side, surface: "handBack" }
          : { type: "elbow", side },
        onHead || !central ? struck : ribs,
      );
    case "elbowBlock":
      return byArm(side, { type: "elbow", side }, onHead || central ? ribs : struck);
    case "highBlock":
      return byArm(
        side,
        { type: "forearm", side, at: BLOCK_AT },
        own(side === "left" ? "templeLeft" : "templeRight"),
      );
    case "parry":
      return byArm(side, { type: "hand", side, surface: "palm" }, {
        type: "proportional",
        of: struck,
        y: { shares: { forearm: PARRY_AHEAD } },
      });
    case "check": {
      const yaw: number = side === "left" ? CHECK_OUT : -CHECK_OUT;
      return [
        AutoMovieMotionHumanReach.leg({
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
        }),
        offer(`${side}Leg`),
      ];
    }
    case "roll":
    case "slip":
    case "sway":
    default:
      return [];
  }
}

/** Bring the arm the strike comes in on to its place and stop the strike there. */
function byArm(
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanEffector,
  target: IAutoMovieMotionFrameTarget,
): readonly IAutoMovieMotionHumanOperand<Instant>[] {
  return [arm(side, effector, target), offer(`${side}Arm`)];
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
