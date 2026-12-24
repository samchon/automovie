import type { AutoMovieHumanSide } from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { bodyOf } from "../statement/bodyOf";
import type { floorWays } from "./floorWays";
import { foothold } from "./foothold";
import { limbsOf } from "./limbsOf";
import { sized } from "./sized";
import { standsOn } from "./standsOn";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type ISpan = Pick<IContact, "from" | "to" | "sets">;

/** The way of a body from standing into another stance, one foot after the other, with places counted from where each part stood. */
export function stanceWays({ body, stood }: standsOn.IStanding) {
  const { leg, legs } = limbsOf(body);
  const { footing, footRaised } = standsOn({ body, stood });

  /** The whole sole at a place, turned about its middle. */
  const placed = (side: AutoMovieHumanSide, goes: foothold.IGoes, span: ISpan): IContact => foothold({ body, stood, part: `${side}Sole`, goes, span });

  /** Steps into a stance. The last position is `stance`. */
  const into = (stance: stanceWays.IStance): stanceWays.IWay => {
    const { first = "right", pose } = stance;
    const kept: Pick<stanceWays.IPose, "arms" | "hands"> = { arms: pose.arms, ...(pose.hands === undefined ? {} : { hands: pose.hands }) };
    const moving: readonly AutoMovieHumanSide[] = [first, OTHER[first]].filter((side) => stance[side] !== undefined);
    /** The hips over a foot, which stands where it did or where it went. */
    const over = (side: AutoMovieHumanSide, went: boolean) => {
      const { x = 0, z = 0 }: foothold.IGoes = went ? stance[side] ?? {} : {};
      return { over: { x, z }, hips: legs({ x: side === "left" ? 0.075 : -0.075, y: -0.022 }) };
    };
    const arrival = (index: number): string => (index === moving.length - 1 ? "stance" : `set${index}`);
    const leaving = (index: number): string => (index === 0 ? "loads" : arrival(index - 1));
    return {
      positions: moving.length === 0 ? [{ ...pose, name: "stance", arrives: 0.8 }] : [
        { name: "loads", arrives: 0.35, ...over(OTHER[moving[0]!], false), ...kept },
        ...moving.flatMap((side, index) => {
          const { x = 0, z = 0 } = stance[side]!;
          return [
            { name: `lift${index}`, arrives: 0.3, ...over(OTHER[side], index > 0), ...kept, feet: [footRaised(side, { x: sized.times(x, 0.5), y: leg(0.054), z: sized.times(z, 0.5) })] },
            index === moving.length - 1 ? { ...pose, name: "stance", arrives: 0.3 } : { name: arrival(index), arrives: 0.3, ...over(side, true), ...kept },
          ];
        }),
      ],
      contacts: moving.flatMap((side, index) => PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: leaving(index), sets: null }))),
      on: (to, sides = SIDES) => sides.flatMap((side) => moving.includes(side)
        ? [placed(side, stance[side]!, { from: arrival(moving.indexOf(side)), to, sets: null })]
        : PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to, sets: null }))),
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: moving.length === 0 ? "stance" : "loads" }],
    };
  };

  /**
   * One step with a throw or a blow, whose beats are `still`, `loads`, where the foot leaves,
   * `passes`, `plants` and `over`, where the weight has come onto that foot.
   */
  const step = ({ side, to, still = 0.3, loads = 0.4, swings = 0.4, bears = 0.35, sinks = leg(0.065), share = 0.7 }: stanceWays.IStep): Pick<floorWays.IWay, "contacts" | "balanced"> & { readonly still: number; readonly positions: readonly Omit<floorWays.IPosition, "arms">[] } => {
    const [other, out] = side === "left" ? (["right", -1] as const) : (["left", 1] as const);
    const { x = 0, z = 0 } = to;
    /** The hips on their way from the foot that stays to the middle and on, after a share of the step. */
    const hips = (part: number, y: sized.ILength) => ({ over: { x: sized.times(x, part), z: sized.times(z, part) }, hips: { x: leg(0.065 * out * (1 - 2 * part)), y }, chest: null });
    return {
      still, positions: [
        { name: "loads", arrives: loads, ...hips(0, leg(-0.022)) }, { name: "passes", arrives: swings / 2, ...hips(0.2, leg(-0.032)), feet: [footRaised(side, { x: sized.times(x, 0.5), y: leg(0.086), z: sized.times(z, 0.5) })], sets: "loads" },
        { name: "plants", arrives: swings / 2, ...hips(0.45, sized.times(sinks, -1)) }, { name: "over", arrives: bears, ...hips(share, sized.times(sinks, -1)) },
      ],
      contacts: [
        ...PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: "loads", sets: null })), placed(side, to, { from: "plants", to: null, sets: null }),
        // The heel behind comes up as the weight goes over the foot ahead.
        footing(`${other}Heel`, {}, { from: "begin", to: "plants", sets: null }), footing(`${other}ToePads`, {}, { from: "begin", to: null, sets: null }),
      ],
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "loads" }],
    };
  };

  return { into, step, placed };
}
export namespace stanceWays {
  /** The body in a stance. */
  export type IPose = Omit<floorWays.IPosition, "name" | "arrives">;

  /** A stance. */
  export interface IStance {
    /** Where each foot goes, counted from where it stood. An absent one stays. */
    readonly left?: foothold.IGoes;
    readonly right?: foothold.IGoes;

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieHumanSide;

    /** Hips, chest and arms in the stance. */
    readonly pose: IPose;
  }

  /** The way into it. */
  export interface IWay {
    /** The positions, the last of which is `stance`. */
    readonly positions: readonly floorWays.IPosition[];

    /** What touches before the feet are there. */
    readonly contacts: readonly IContact[];

    /** The feet in the stance, until a position or to the end. */
    readonly on: (to: string | null, sides?: readonly AutoMovieHumanSide[]) => readonly IContact[];

    /** Where the weight is kept on the way. */
    readonly balanced: AutoMovieMotionPassage.ICourse["balanced"];
  }

  /** One step. */
  export interface IStep {
    /** The foot that steps. */
    readonly side: AutoMovieHumanSide;

    /** To the left and ahead of where it stood, and degrees by which its toes turn to the left. */
    readonly to: foothold.IGoes;

    /** Seconds of standing, until the foot leaves, in the air, and until the weight is over it. */
    readonly still?: number;
    readonly loads?: number;
    readonly swings?: number;
    readonly bears?: number;

    /** How far the hips sink. A fifteenth of a leg when absent. */
    readonly sinks?: sized.ILength;

    /** How far they have come from the one foothold to the other one at `over`. 0.5, the weight is on both feet. 0.7 when absent. */
    readonly share?: number;
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const OTHER = { left: "right", right: "left" } as const;
const PARTS = ["Heel", "ToePads"] as const;
