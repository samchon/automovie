import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanWeapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import type { performLayered } from "../layered-action/performLayered";
import { performSided } from "../layered-action/performSided";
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
  return performSided<Instant>(context, bladeHand(p), (side) => {
    const strike: IAutoMovieMotionHumanOperand<Instant> = AutoMovieMotionHumanWeapon.strike<Instant>({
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
    return {
      family: line === undefined ? "swordThrust" : "swordCut",
      decisive: "stroke",
      interrupts: readBladeCuts(line === undefined ? "stroke" : "strokeEnd"),
      timing: {
        ...(p.manner === undefined ? {} : { manner: p.manner }),
        phases: [
          {
            name: "prepare",
            length: { type: "operation", operation: strike, end: "windup" },
            event: false,
          },
          {
            name: "strokeStart",
            length: { type: "operation", operation: strike, start: "windup", end: "contact" },
          },
          {
            name: "stroke",
            length: { type: "operation", operation: strike, start: "contact", end: "through" },
          },
          ...(stays
            ? []
            : [
                {
                  name: "strokeEnd",
                  length: { type: "operation", operation: strike, start: "through" },
                } satisfies IAutoMovieMotionHumanPhases.IPhase<Instant>,
              ]),
        ],
      },
      limbs: [strike, ...bladeSupport(p, side, "start", "strokeStart")],
    };
  });
}
