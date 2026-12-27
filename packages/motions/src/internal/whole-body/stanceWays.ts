import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { bodyOf } from "../statement/bodyOf";
import { sum } from "../statement/sum";
import { FOOT_PARTS } from "./FOOT_PARTS";
import { SIDES } from "./SIDES";
import type { floorWays } from "./floorWays";
import { foothold } from "./foothold";
import { limbsOf } from "./limbsOf";
import { otherOf } from "./otherOf";
import { sized } from "./sized";
import { standsOn } from "./standsOn";

/** The way of a body from standing into another stance, one foot after the other, with places counted from where each part stood. */
export function stanceWays({ body, stood }: standsOn.IStanding) {
  const { leg } = limbsOf(body);
  const { footing, footRaised } = standsOn({ body, stood });

  /** The whole sole at a place, turned about its middle. */
  const placed = (
    side: AutoMovieBodySide,
    goes: foothold.IGoes,
    span: ISpan,
  ): IContact => foothold({ body, stood, part: `${side}Sole`, goes, span });

  /** Steps into a stance. The last position is `stance`. */
  const into = (stance: stanceWays.IStance): stanceWays.IWay => {
    const { first = "right", pose } = stance;
    const kept: Pick<stanceWays.IPose, "arms" | "hands"> = {
      arms: pose.arms,
      ...(pose.hands === undefined ? {} : { hands: pose.hands }),
    };
    const moving: readonly AutoMovieBodySide[] = [first, otherOf(first)].filter(
      (side) => stance[side] !== undefined,
    );
    /** The hips over a foot, wherever it stands. */
    const over = (side: AutoMovieBodySide) => ({
      bears: { [`${side}Sole`]: 1 },
      hips: null,
    });
    const landing = (index: number): string => `set${index}`;
    /** The moment at which the weight is off a foot. */
    const leaving = (index: number): string => (index === 0
      ? "loads"
      : `loads${index}`);
    return {
      positions: moving.length === 0 ? [{ ...pose, name: "stance", arrives: 0.8 }] : [
        ...moving.flatMap((side, index) => {
          const { x = 0, z = 0 } = stance[side]!;
          const stands = { ...over(otherOf(side)), ...kept };
          return [
            { name: leaving(index), arrives: index === 0 ? LOADS : CROSSES, ...stands },
            { name: `lift${index}`, arrives: 0.3, ...stands, feet: [footRaised(side, { x: sized.times(x, 0.5), y: leg(0.054), z: sized.times(z, 0.5) })] },
            // A foot comes down while the weight is on its way, and bears its share only after that.
            { name: landing(index), arrives: 0.3, hips: null, ...kept },
          ];
        }),
        { ...pose, name: "stance", arrives: LOADS },
      ],
      contacts: moving.flatMap((side, index) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, {
        // The heel that stayed comes up as the weight goes over the foot that has landed.
        from: "begin", to: index > 0 && part === "Heel" ? landing(index - 1) : leaving(index), sets: null,
      }))),
      on: (to, sides = SIDES) => sides.flatMap((side) => moving.includes(side)
        ? [placed(side, stance[side]!, { from: landing(moving.indexOf(side)), to, sets: null })]
        : FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to, sets: null }))),
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: moving.length === 0 ? "stance" : "loads" }],
    };
  };

  /**
   * One step with a throw or a blow, whose beats are `still`, `loads`, where the foot leaves,
   * `passes`, `plants` and `over`, where the weight has come onto that foot.
   */
  const step = (
    { side, to, still = 0.3, loads = 0.4, swings = 0.4, bears = 0.35, sinks = leg(
      0.065,
    ), share = 0.7 }: stanceWays.IStep,
  ): Pick<floorWays.IWay, "contacts" | "balanced"> & { readonly still: number; readonly positions: readonly Omit<floorWays.IPosition<sized.IShare>, "arms">[] } => {
    const other: AutoMovieBodySide = otherOf(side);
    const { x = 0, z = 0 } = to;
    /** The hips so far down, and between the foot that stays and the one that has stepped after a share of the step. The trunk is left to the throw or the blow. */
    const between = (part: number) => ({
      bears: {
        [`${other}ToePads`]: sum(1, { value: part, factor: -1 }),
        [`${side}Sole`]: part,
      },
      hips: { x: null, y: sized.times(sinks, -1), z: null },
      chest: null,
      leans: null,
    });
    const half = sum({ value: swings, factor: 0.5 });
    const stays = {
      bears: { [`${other}Sole`]: 1 },
      hips: null,
      leans: null,
    } as const;
    return {
      still, positions: [
        { name: "loads", arrives: loads, ...stays }, { name: "passes", arrives: half, ...stays, feet: [footRaised(side, { x: sized.times(x, 0.5), y: leg(0.086), z: sized.times(z, 0.5) })], sets: "loads" },
        { name: "plants", arrives: half, ...between(0.45) }, { name: "over", arrives: bears, ...between(share) },
      ],
      contacts: [
        ...FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: "loads", sets: null })), placed(side, to, { from: "plants", to: null, sets: null }),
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
    readonly first?: AutoMovieBodySide;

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
    readonly on: (
      to: string | null,
      sides?: readonly AutoMovieBodySide[],
    ) => readonly IContact[];

    /** Where the weight is kept on the way. */
    readonly balanced: AutoMovieMotionPassage.ICourse["balanced"];
  }

  /** One step. */
  export interface IStep {
    /** The foot that steps. */
    readonly side: AutoMovieBodySide;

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
/**
 * Seconds in which the weight goes between a place over one foot and one between both, and in which
 * it goes from one foot over to the other one while both bear. Chosen, not measured.
 */
const LOADS: number = 0.35;
const CROSSES: number = 0.7;

type IContact = AutoMovieMotionPassage.ICourse.IContact;

type ISpan = Pick<IContact, "from" | "to" | "sets">;
