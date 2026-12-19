import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartStrike,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { actWithHand } from "../guard-pose/actWithHand";
import { performLayered } from "../layered-action/performLayered";
import { strikeTarget } from "../striking-actions/strikeTarget";
import { BLADE_RANGES } from "./BLADE_RANGES";
import { bladeHand } from "./bladeHand";
import { bladePoint } from "./bladePoint";
import { bladeSupport } from "./bladeSupport";
import { readBladeCuts } from "./readBladeCuts";

type Instant =
  | "prepare"
  | "strokeStart"
  | "stroke"
  | "strokeEnd"
  | "start"
  | "end";

/**
 * Where each cut comes from, across the line to the target: out to the blade
 * hand's side and up (Meyer 1570, the cutting diagram).
 */
const LINES: Readonly<
  Record<IAutoMovieMotionHumanSword.Line, Readonly<Record<"out" | "up", number>>>
> = {
  above: { out: 0, up: 1 },
  aboveForehand: { out: Math.SQRT1_2, up: Math.SQRT1_2 },
  forehand: { out: 1, up: 0 },
  belowForehand: { out: Math.SQRT1_2, up: -Math.SQRT1_2 },
  below: { out: 0, up: -1 },
  belowBackhand: { out: -Math.SQRT1_2, up: -Math.SQRT1_2 },
  backhand: { out: -1, up: 0 },
  aboveBackhand: { out: -Math.SQRT1_2, up: Math.SQRT1_2 },
};

/** A cut turns this far from its chamber to the contact, degrees (provisional). */
const SWING: number = 110;

/**
 * Where a cut lands, as a share of the blade from the hand: the centre of
 * percussion of a uniform bar swung about its end, where the blow leaves no
 * shock in the hand.
 */
const PERCUSSION: number = 2 / 3;

/**
 * Cut along a line or thrust with a held weapon, or with the hand, and recover.
 * Without `from` the point is thrust.
 */
export function playBladeAttack(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanSword.IAttack & Pick<IAutoMovieMotionHumanSword.ICut, "from">
  >,
  speed?: IAutoMovieMotionHumanVariation.IRange,
): ReturnType<typeof performLayered> {
  const p: typeof context.params = context.params;
  const line: (typeof LINES)[IAutoMovieMotionHumanSword.Line] | undefined =
    p.from === undefined ? undefined : LINES[p.from];
  const aimed: IAutoMovieMotionFrameTarget = strikeTarget(
    p.target ?? { kind: "none" },
  );
  const working: boolean =
    line === undefined || (p.tip !== undefined && (p.edge ?? p.tip) === p.tip);
  const stays: boolean = p.outcome === "parried" && p.taken === true;
  const hand: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule = bladeHand(p);
  const strikes: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionHumanPartStrike<Instant>>> = {
    left: strikeWith("left"),
    right: strikeWith("right"),
  };
  /** The phase length a strike gives, from the stroke of the hand that strikes. */
  function timed(
    length: (strike: IAutoMovieMotionHumanPartStrike<Instant>) => IAutoMovieMotionHumanPhases.Length,
  ): IAutoMovieMotionHumanPhases.Length {
    return typeof hand === "string"
      ? length(strikes[hand])
      : { type: "sided", by: hand, left: length(strikes.left), right: length(strikes.right) };
  }
  function strikeWith(side: AutoMovieHumanSide): IAutoMovieMotionHumanPartStrike<Instant> {
    return AutoMovieMotionHumanWeapon.strike<Instant>({
      limb: `${side}Arm`,
      effector: bladePoint(p, working ? 1 : PERCUSSION, side),
      // Faced on the performer: +Z toward them, +X to their right, +Y up.
      target: {
        type: "proportional",
        of: aimed,
        axes: "world",
        toward: { type: "root" },
        // A parried attack stops where the parry stands, a forearm short.
        ...(p.outcome === "parried" ? { z: { shares: { forearm: 1 } } } : {}),
      },
      through:
        line === undefined
          ? { x: 0, y: 0, z: -1 }
          : {
              x: side === "right" ? -line.out : line.out,
              y: -line.up,
              z: 0,
            },
      ...(line === undefined
        ? { windup: { bend: { type: "preset", preset: "tucked" } } }
        : { swing: SWING }),
      outcome:
        p.feint !== undefined
          ? { type: "feint", share: p.feint }
          : p.target === undefined || p.outcome === "parried"
            ? { type: "extend" }
            : { type: "land" },
      peak:
        speed ?? (line === undefined ? BLADE_RANGES.thrust : BLADE_RANGES.cut),
      tracking: "corrected",
      recourse:
        p.advance === "none"
          ? []
          : p.advance === "lunge"
            ? ["step", "lower"]
            : ["step"],
      start: "start",
      time: "stroke",
      ...(stays ? {} : { end: "end" }),
    });
  }
  return performLayered<Instant>(context, {
    family: line === undefined ? "swordThrust" : "swordCut",
    decisive: "stroke",
    interrupts: readBladeCuts(line === undefined ? "stroke" : "strokeEnd"),
    timing: {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        {
          name: "prepare",
          length: timed((operation) => ({ type: "operation", operation, end: "windup" })),
          event: false,
        },
        {
          name: "strokeStart",
          length: timed((operation) => ({
            type: "operation",
            operation,
            start: "windup",
            end: "contact",
          })),
        },
        {
          name: "stroke",
          length: timed((operation) => ({
            type: "operation",
            operation,
            start: "contact",
            end: "through",
          })),
        },
        ...(stays
          ? []
          : [
              {
                name: "strokeEnd" as const,
                length: timed((operation) => ({ type: "operation", operation, start: "through" })),
              },
            ]),
      ],
    },
    limbs: [
      actWithHand(hand, (side) => strikes[side]),
      ...bladeSupport(p, "start", "strokeStart"),
    ],
  });
}
