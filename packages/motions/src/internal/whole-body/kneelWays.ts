import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference } from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { OPEN } from "../statement/OPEN";
import { ZERO } from "../statement/ZERO";
import { bodyOf } from "../statement/bodyOf";
import { bounded } from "../statement/bounded";
import { facing } from "../statement/facing";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { FINGERS } from "./FINGERS";
import type { IFingers } from "./IFingers";
import type { floorWays } from "./floorWays";
import { limbsOf } from "./limbsOf";
import { standsOn } from "./standsOn";
import { tilted } from "./tilted";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPose = Omit<kneelWays.IPosition, "name" | "arrives">;

/**
 * Ways of a body from standing into a crouch and onto one knee or both, and up again.
 *
 * Places are shares of a leg, all of them chosen. A knee bends by about 140 degrees and an ankle up
 * by little more than ten, so who crouches low stands on the balls of the feet.
 */
export function kneelWays({ body, stood, ground }: kneelWays.IWho) {
  const { leg, legs } = limbsOf(body);
  const { footing, footRaised } = standsOn({ body, stood });

  /** Palms on the front of their thighs, so much nearer to the hip than the middle. */
  const laid = (sides: readonly AutoMovieHumanSide[], higher: number): Pick<kneelWays.IPosition, "hands" | "meets"> => ({
    hands: Object.fromEntries(sides.map((side) => [side, { fingers: FINGERS.eased }])),
    meets: sides.map((side) => [`${side}Palm`, facing(shifted(onPart(body, `${side}ThighFront`), { z: leg(higher) })), tilted(45)] as const),
  });
  const foot = (side: AutoMovieHumanSide, span: Pick<IContact, "from" | "to" | "sets">): readonly IContact[] => [footing(`${side}Heel`, {}, span), footing(`${side}ToePads`, {}, span)];

  /** The hips sink between bent knees, stay and come up again: `lowest`, `kept` and `stood`. */
  const crouch = ({ low, braced = true, seconds: { lowers, holds, rises } }: kneelWays.ICrouch): kneelWays.IWay => {
    const { flat, ...pose } = LOWS[low];
    const down: IPose = { hips: legs(pose.hips), chest: legs(pose.chest), arms: braced ? HANGING : [35, 5], ...(braced ? laid(SIDES, 0) : {}) };
    return {
      positions: [{ ...down, name: "lowest", arrives: lowers }, ...(holds === 0 ? [] : [{ ...down, name: "kept", arrives: holds }]), ...(rises === null ? [] : [{ name: "stood", arrives: rises, hips: {}, arms: HANGING }])],
      contacts: SIDES.flatMap((side): readonly IContact[] => [
        footing(`${side}ToePads`, {}, { from: "begin", to: null, sets: null }),
        ...(flat ? [footing(`${side}Heel`, {}, { from: "begin", to: null, sets: null })] : [
          footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), ...(rises === null ? [] : [footing(`${side}Heel`, {}, { from: "stood", to: null, sets: holds === 0 ? "lowest" : "kept" })]),
        ]),
      ]),
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: null }],
    };
  };

  /**
   * One foot steps back and its knee comes to the ground, at `down`. The other knee may follow, at
   * `second`, and the hips may go back over the heels. The body has settled at `settled` and rests
   * until `kept`. When it rises, it stands again at `rest`.
   */
  const kneel = ({ side, on, leans = 0, braced = true, seconds, rises = false }: kneelWays.IKneel): kneelWays.IWay => {
    const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const out: number = outward(side);
    const arms = [leans, 5] as const;
    const above: IPose = { hips: legs({ x: -0.075 * out }), arms: HANGING };
    const apart: IPose = { hips: legs({ y: -0.13, z: -0.39 }), arms: HANGING };
    const swing: IPose = { hips: legs({ x: -0.075 * out, y: -0.032, z: -0.054 }), arms: HANGING, feet: [footRaised(side, legs({ y: 0.065, z: -BACK / 2 }))] };
    const down: IPose = { hips: legs({ y: -0.475, z: KNEE }), arms: HANGING };
    const leaning = (y: number, z: number): IPose => ({ hips: legs({ y, z }), chest: legs({ z: z + 0.3 * Math.sin((leans * Math.PI) / 180) }), arms });
    const last: IPose = {
      ...(on === "one" ? down : on === "both" ? leaning(-0.485, -0.505) : leaning(-0.58, -0.7)),
      // The arm of the knee that is down is too short for its upright thigh, unless the trunk leans.
      ...(!braced ? {} : on === "one" ? laid([other], 0) : laid(SIDES, 0.11)),
    };
    // The weight goes over the first knee while the other foot leaves the ground.
    const shifting: IPose = { hips: legs({ x: 0.075 * out, y: -0.485, z: -0.505 }), arms };
    const { step, lower, settle, hold } = seconds;
    const ends: string = hold === 0 ? "settled" : "kept";
    const knelt = (one: AutoMovieHumanSide, from: string, sets: string, toes: string): readonly IContact[] => [
      { ...footing(`${one}ToePads`, legs({ z: -BACK }), { from: toes, to: rises ? "up" : null, sets: null }), hold: TUCKED },
      { a: shifted(ground, legs({ x: 0.1 * outward(one), z: KNEE })), b: onPart(body, `${one}Knee`), hold: tilted(35), from, to: rises ? ends : null, sets },
    ];
    return {
      positions: [
        { ...above, name: "load", arrives: LOAD }, { ...swing, name: "out", arrives: step / 2 }, { ...apart, name: "back", arrives: step / 2 }, { ...down, name: "down", arrives: lower },
        ...(on === "one" ? [] : [
          { ...shifting, name: "shifts", arrives: FOLLOWS }, { ...shifting, name: "passes", arrives: FOLLOWS, feet: [footRaised(other, legs({ y: 0.16, z: -BACK / 2 }))] },
          { ...leaning(-0.485, -0.505), name: "second", arrives: FOLLOWS },
        ]),
        { ...last, name: "settled", arrives: settle }, ...(hold === 0 ? [] : [{ ...last, name: "kept", arrives: hold }]),
        ...(!rises ? [] : [
          { ...apart, name: "up", arrives: lower }, { ...swing, name: "returns", arrives: step / 2 }, { ...above, name: "home", arrives: step / 2 },
          { name: "rest", arrives: 0.4, hips: {}, arms: HANGING },
        ]),
      ],
      contacts: [
        ...foot(side, { from: "begin", to: "load", sets: null }), ...knelt(side, "down", "back", "back"), ...(rises ? foot(side, { from: "home", to: null, sets: null }) : []),
        ...foot(other, { from: "begin", to: on === "one" ? null : "shifts", sets: null }), ...(on === "one" ? [] : knelt(other, "second", "shifts", "second")),
      ],
      balanced: [
        { bodies: [bodyOf.id(body)], from: "begin", to: "load" }, { bodies: [bodyOf.id(body)], from: "down", to: on === "one" ? ends : "shifts" },
        ...(on === "one" ? [] : [{ bodies: [bodyOf.id(body)] as const, from: "second", to: null }]), ...(rises ? [{ bodies: [bodyOf.id(body)] as const, from: "home", to: null }] : []),
      ],
    };
  };

  return { crouch, kneel };
}
export namespace kneelWays {
  /** Who goes down, and on what. */
  export interface IWho extends standsOn.IStanding {
    /** The level ground under the body as it stands, with `+Y` up and `+Z` ahead of it. */
    readonly ground: IAutoMovieFrameReference;
  }

  /** How the body is at a moment. */
  export interface IPosition extends Omit<floorWays.IPosition, "hands"> {
    /** Shapes of the hands that lie somewhere. */
    readonly hands?: Readonly<Partial<Record<AutoMovieHumanSide, { readonly fingers: IFingers }>>>;

    /** Sites of the body that come to a frame, such as a palm to a thigh. */
    readonly meets?: readonly (readonly [end: string, target: IAutoMovieFrameReference, hold?: IAutoMovieDirections])[];
  }

  /** A way down, and up again where it is asked for. */
  export interface IWay extends Pick<floorWays.IWay, "contacts" | "balanced"> {
    readonly positions: readonly IPosition[];
  }

  /** A crouch. */
  export interface ICrouch {
    /** Half way with flat feet, as low as a seat, or as low as the knees let the hips come. */
    readonly low: keyof typeof LOWS;

    /** Whether the hands lie on the thighs. They do when absent, else the arms hang ahead. */
    readonly braced?: boolean;

    /** Seconds down, of the rest and up again. `null`, the body stays down. */
    readonly seconds: { readonly lowers: number; readonly holds: number; readonly rises: number | null };
  }

  /** A kneel. */
  export interface IKneel {
    /** The knee that comes down first. */
    readonly side: AutoMovieHumanSide;

    /** On one knee, upright on both, or back over the heels. */
    readonly on: "one" | "both" | "heels";

    /** Degrees by which the trunk leans ahead on both knees. 0 when absent. */
    readonly leans?: number;

    /** Whether the hands lie on the thighs. They do when absent, else they hang. */
    readonly braced?: boolean;

    /** Seconds of the step back, down to the first knee, until the body has settled, and of the rest there. */
    readonly seconds: Readonly<Record<"step" | "lower" | "settle" | "hold", number>>;

    /** Whether the body stands up again. It stays down when absent. */
    readonly rises?: boolean;
  }

  /** Seconds from the begin of the way to the first knee on the ground, and from there until the body has settled. */
  export function lasts({ on, seconds: { step, lower, settle } }: Pick<IKneel, "on" | "seconds">): readonly [down: number, settled: number] {
    return [LOAD + step + lower, (on === "one" ? 0 : 3 * FOLLOWS) + settle];
  }
}

/** Legs to the hips and ahead to the chest, and whether the heels stay down. */
const LOWS = {
  half: { hips: { y: -0.26, z: -0.3 }, chest: { z: -0.065 }, flat: true },
  seat: { hips: { y: -0.4, z: -0.1 }, chest: { z: 0.075 }, flat: false },
  deep: { hips: { y: -0.525, z: 0 }, chest: { z: 0.11 }, flat: false },
} as const;

function outward(side: AutoMovieHumanSide): number {
  return side === "left" ? 1 : -1;
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const HANGING = [0, 5] as const;

/** Seconds of the first shift of the weight, and of each of the three beats in which the second knee follows. */
const LOAD: number = 0.3;
const FOLLOWS: number = 0.2;

/** Legs by which a foot steps back, and where the knees come to the ground. */
const BACK: number = 0.95;
const KNEE: number = -0.4;

/** The pads of the toes stay while the foot stands up over them. */
const TUCKED: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: OPEN, turnY: bounded(15), turnZ: bounded(10) };
