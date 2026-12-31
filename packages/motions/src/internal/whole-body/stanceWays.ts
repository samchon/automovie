import type { AutoMovieBodySide, IAutoMovieStagingNumber } from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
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
  const into = <Duration extends AutoMovieMotionWhen>(
    stance: stanceWays.IStance<Duration>,
  ): stanceWays.IWay<Duration> => {
    const { first, pose, lift, seconds } = stance;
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
      positions: [
        ...moving.flatMap((side, index): readonly floorWays.IPosition<Duration>[] => {
          const { x = 0, z = 0 } = stance[side]!;
          const stands = { ...over(otherOf(side)), ...kept };
          return [
            { name: leaving(index), arrives: index === 0 ? seconds.loads : seconds.crosses, ...stands },
            { name: `lift${index}`, arrives: seconds.lifts, sets: leaving(index), ...stands, feet: [footRaised(side, { x: sized.times(x, 0.5), y: leg(lift), z: sized.times(z, 0.5) })] },
            // A foot comes down while the weight is on its way, and bears its share only after that.
            { name: landing(index), arrives: seconds.lands, hips: null, ...kept },
          ];
        }),
        { ...pose, name: "stance", arrives: seconds.settles },
      ],
      contacts: moving.flatMap((side, index) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, {
        // The heel that stayed comes up as the weight goes over the foot that has landed.
        from: "begin", to: index > 0 && part === "Heel" ? landing(index - 1) : leaving(index), sets: null,
      }))),
      on: (to, sides = SIDES) => [
        ...moving.flatMap((side, index) => sides.includes(side) ? [placed(side, stance[side]!, { from: landing(index), to, sets: null })] : []),
        ...sides.filter((side) => stance[side] === undefined).flatMap((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to, sets: null }))),
      ],
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: moving.length === 0 ? "stance" : "loads" }],
    };
  };

  /**
   * One step with a throw or a blow, whose beats are `still`, `loads`, where the foot leaves,
   * `passes`, `plants` and `over`, where the weight has come onto that foot.
   */
  const step = (
    { side, to, still, loads, swings, bears, sinks, share, lift, landingShare }: stanceWays.IStep,
  ): Pick<floorWays.IWay, "contacts" | "balanced"> & { readonly still: IAutoMovieStagingNumber; readonly positions: readonly Omit<floorWays.IPosition<IAutoMovieStagingNumber>, "arms">[] } => {
    const other: AutoMovieBodySide = otherOf(side);
    const { x = 0, z = 0 } = to;
    /** The hips so far down, and between the foot that stays and the one that has stepped after a share of the step. The trunk is left to the throw or the blow. */
    const between = (part: IAutoMovieStagingNumber) => ({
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
        { name: "loads", arrives: loads, ...stays }, { name: "passes", arrives: half, ...stays, feet: [footRaised(side, { x: sized.times(x, 0.5), y: leg(lift), z: sized.times(z, 0.5) })], sets: "loads" },
        { name: "plants", arrives: half, ...between(landingShare) }, { name: "over", arrives: bears, ...between(share) },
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

  /** Durations on the way into a stance, each counted from the position before. */
  export interface ISeconds<Duration extends AutoMovieMotionWhen = number> {
    /** Until the weight is off the first foot. */
    readonly loads: Duration;

    /** Until the weight has crossed from over one foot to over the other one, which lets a second foot leave. */
    readonly crosses: Duration;

    /** Until a foot is highest, and from there until it lands. */
    readonly lifts: Duration;
    readonly lands: Duration;

    /** From the last landing until the body is in the stance, or from the begin where no foot goes. */
    readonly settles: Duration;
  }

  /** Height and durations of an unhurried way into a stance. Chosen, not measured. */
  export const STEPS: Required<Pick<IStance, "lift" | "seconds">> = {
    lift: 0.054,
    seconds: { loads: 0.35, crosses: 0.7, lifts: 0.3, lands: 0.3, settles: 0.35 },
  };

  /** A stance. */
  export interface IStance<Duration extends AutoMovieMotionWhen = number> {
    /** Where each foot goes, counted from where it stood. An absent one stays. */
    readonly left?: foothold.IGoes;
    readonly right?: foothold.IGoes;

    /** The foot that goes first where both go. */
    readonly first: AutoMovieBodySide;

    /** Leg lengths above the ground at each lift. */
    readonly lift: IAutoMovieStagingNumber;

    readonly seconds: ISeconds<Duration>;

    /** Hips, chest and arms in the stance. */
    readonly pose: IPose;
  }

  /** The way into it. */
  export interface IWay<Duration extends AutoMovieMotionWhen = number> {
    /** The positions, the last of which is `stance`. */
    readonly positions: readonly floorWays.IPosition<Duration>[];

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

    /** Seconds standing before shifting the weight. */
    readonly still: IAutoMovieStagingNumber;

    /** Seconds to shift the weight off the stepping foot. */
    readonly loads: IAutoMovieStagingNumber;

    /** Seconds in the air. Each half uses half this value. A draw per body gives both halves the same duration. */
    readonly swings: IAutoMovieStagingNumber;

    /** Seconds from planting the foot until it bears its share of the weight. */
    readonly bears: IAutoMovieStagingNumber;

    /** How far the hips sink. */
    readonly sinks: sized.ILength;

    /** How far they have come from the one foothold to the other one at `over`. 0.5, the weight is on both feet. */
    readonly share: IAutoMovieStagingNumber;

    /** Leg lengths above the ground at `passes`. */
    readonly lift: IAutoMovieStagingNumber;

    /** Share of the distance between footholds covered by the hips at `plants`. */
    readonly landingShare: IAutoMovieStagingNumber;
  }
}

type IContact = AutoMovieMotionPassage.ICourse.IContact;

type ISpan = Pick<IContact, "from" | "to" | "sets">;
