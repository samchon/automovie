import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference } from "@automovie/interface";

import { ZERO } from "../statement/ZERO";
import { bounded } from "../statement/bounded";
import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { at } from "../statement/at";
import { bodyOf } from "../statement/bodyOf";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { SPREADS } from "./SPREADS";
import { limbsOf } from "./limbsOf";
import { foothold } from "./foothold";
import { sideOfPart } from "./sideOfPart";
import { sized } from "./sized";
import { standsOn } from "./standsOn";
import { tilted } from "./tilted";
import { SIDES } from "./SIDES";
import { otherOf } from "./otherOf";
import { outOf } from "./outOf";
import { HANGING } from "./HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type ISpan = Pick<IContact, "from" | "to" | "sets">;

/**
 * Ways of a body from standing down to the ground, and postures on it.
 *
 * It faces ahead all the time. On the hands, the feet are behind them. On the seat and on the
 * back, the feet are ahead of the hips and the head is behind them. Places are shares of a leg,
 * all of them chosen.
 */
export function floorWays({ body, stood, act, ground, lay, first = "right" }: floorWays.IWho) {
  const second: AutoMovieBodySide = otherOf(first);
  const { leg, legs } = limbsOf(body);
  const { footing, footRaised } = standsOn({ body, stood });

  /** A part of the body at a place over the ground. An axis that is not stated is open. */
  const raised = (part: string, place: sized.IShift): IAutoMovieMotionPlacing => ({ frame: onPart(body, part), in: ground, place, spread: SPREADS.chest });

  /** The chest so far over the ground, wherever else it is. */
  const chestUp = (y: sized.ILength): IAutoMovieMotionPlacing => raised("chest", { y });

  /** A region of the skin that lies down on the ground where it then is, and stays there. */
  const lain = (part: string, span: ISpan): IContact => {
    const kept = { type: "kept", at: lay ?? (span.from === "begin" ? stood : at(`${act}/${span.from}`)) } as const;
    return { a: ground, b: onPart(body, part), hold: { ...tilted(50), x: kept, y: ZERO, z: kept }, ...span };
  };

  /** A palm with its fingers ahead on the ground, or beside another level site. */
  const palm = (side: AutoMovieBodySide, { x = 0, z = 0 }: sized.IShift, span: ISpan, on: IAutoMovieFrameReference = ground): IContact =>
    ({ a: shifted(on, { x: sized.times(x, outOf(side)), z }), b: onPart(body, `${side}Palm`), hold: PALM, ...span });

  /** The ball of a foot on the ground with the heel up over it, so far ahead of where it stood at the begin. */
  const tucked = (side: AutoMovieBodySide, z: sized.ILength, span: ISpan): IContact => ({ ...footing(`${side}ToePads`, { z }, span), hold: foothold.TUCKED });

  /** A knee on the ground, so far ahead of where the body stood. */
  const knee = (side: AutoMovieBodySide, z: sized.ILength, span: ISpan): IContact =>
    ({ a: shifted(ground, { x: leg(0.1 * outOf(side)), z }), b: onPart(body, `${side}Knee`), hold: tilted(40), ...span });

  /** Both feet stand until the heels come up, and then one foot leaves after the other. */
  const lifts = (leaves: string, follows: string): readonly IContact[] => [
    ...SIDES.map((side) => footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null })),
    footing(`${first}ToePads`, {}, { from: "begin", to: leaves, sets: null }), footing(`${second}ToePads`, {}, { from: "begin", to: follows, sets: null }),
  ];

  /** The body of a front support: hips and chest on the line from the shoulders over the palms to the toes. */
  const front = (): floorWays.IPose => ({ hips: legs({ y: -0.55, z: 0.02 }), chest: legs({ z: 0.33 }), arms: HANGING, hands: FREE, feet: [chestUp(leg(0.56))] });

  /** The body on hands and knees. */
  const allFours = (): floorWays.IPose => ({ hips: legs({ y: -0.47, z: KNEES }), chest: legs({ z: 0.34 }), arms: HANGING, hands: FREE });

  /** The body on its seat, almost upright. */
  const sitting = (): floorWays.IPose => ({ hips: legs({ y: -0.88, z: SEAT }), chest: legs({ z: SEAT - 0.075 }), arms: HANGING, hands: FREE });

  /** The body on its back, with the arms beside it. */
  const lying = (): floorWays.IPose => ({ hips: legs({ y: -0.89, z: SEAT }), chest: legs({ z: SEAT - 0.32 }), arms: HANGING, feet: [chestUp(leg(0.12))] });

  /** The body on its front. */
  const flat = (): floorWays.IPose => ({ hips: legs({ y: -0.87, z: 0 }), chest: legs({ z: 0.32 }), arms: HANGING, hands: FREE, feet: [chestUp(leg(0.13))] });

  /** Both palms come to the ground ahead of the feet. */
  const FOLDS: floorWays.IPosition = { name: "folds", arrives: 0.8, hips: legs({ y: -0.43, z: -0.24 }), chest: legs({ z: 0.09 }), arms: HANGING, hands: FREE };

  /**
   * Onto both palms, and then one foot after the other back, until the body is one line from the
   * head to the heels. The palms and the toe pads bear it.
   */
  const plank = ({ folds, passes = { hips: legs({ y: -0.52, z: 0 }), chest: legs({ z: 0.32 }) }, pose = front(), back = leg(BACK), lift = leg(0.085), palms, toes }: floorWays.IPlank = {}): floorWays.IWay => {
    const stepping = { ...passes, arms: HANGING, hands: FREE } as const;
    return {
      positions: [
        { ...FOLDS, ...folds }, { name: "steps", arrives: 0.3, hips: legs({ y: -0.45, z: -0.11 }), chest: legs({ z: 0.22 }), arms: HANGING, hands: FREE, ...folds, feet: [footRaised(first, { y: lift, z: sized.times(back, 0.5) })] },
        { ...stepping, name: "stepped", arrives: 0.3 }, { ...stepping, name: "follows", arrives: 0.3, feet: [footRaised(second, { y: lift, z: sized.times(back, 0.5) })] },
        { ...pose, name: "plank", arrives: 0.3 },
      ],
      contacts: lifts("folds", "stepped"),
      on: (part, to) => {
        const side: AutoMovieBodySide = sideOfPart(part);
        if (part.endsWith("Palm")) {
          const span: ISpan = { from: "folds", to, sets: "still" };
          return palms?.(side, span) ?? palm(side, legs({ x: PALMS, z: REACH }), span);
        }
        const span: ISpan = { from: side === first ? "stepped" : "plank", to, sets: null };
        return toes?.(side, span) ?? tucked(side, back, span);
      },
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "folds" }],
    };
  };

  /** Down on both palms and then on both knees, with the hips over the knees. The palms, the knees and the toe pads bear the body. */
  const fours = (): floorWays.IWay => {
    const passes = { hips: legs({ y: -0.48, z: 0.02 }), chest: legs({ z: 0.34 }), arms: HANGING, hands: FREE } as const;
    const half = legs({ y: 0.055, z: SHANK / 2 });
    return {
      positions: [
        FOLDS, { ...passes, name: "tips", arrives: 0.4 }, { ...passes, name: "steps", arrives: 0.3, feet: [footRaised(first, half)] }, { ...passes, name: "stepped", arrives: 0.3 },
        { ...passes, name: "follows", arrives: 0.3, feet: [footRaised(second, half)] }, { ...allFours(), name: "fours", arrives: 0.3 },
      ],
      contacts: lifts("tips", "stepped"),
      on: (part, to) => {
        const side: AutoMovieBodySide = sideOfPart(part);
        const came: string = side === first ? "stepped" : "fours";
        if (part.endsWith("Palm")) return palm(side, legs({ x: 0.19, z: REACH }), { from: "folds", to, sets: "still" });
        return part.endsWith("Knee") ? knee(side, leg(KNEES), { from: came, to, sets: null }) : tucked(side, leg(SHANK), { from: came, to, sets: null });
      },
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "folds" }],
    };
  };

  /** Into a crouch, back onto both palms behind the body, and down on the seat with bent knees. The seat, the heels and the toe pads bear it. */
  const seated = (): floorWays.IWay => ({
    positions: [
      { name: "crouches", arrives: 0.7, hips: legs({ y: -0.54, z: -0.215 }), chest: legs({ z: 0.02 }), arms: [30, 5] }, { name: "props", arrives: 0.4, hips: legs({ y: -0.71, z: -0.43 }), chest: legs({ z: -0.645 }), arms: HANGING, hands: FREE },
      { ...sitting(), name: "seated", arrives: 0.4 },
    ],
    contacts: SIDES.flatMap((side) => [
      footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), palm(side, legs({ x: 0.24, z: SEAT - 0.215 }), { from: "props", to: "seated", sets: "crouches" }),
    ]),
    on: (part, to) => part === "seat" ? lain(part, { from: "seated", to, sets: "props" })
      // The heels were up in the crouch.
      : part.endsWith("Heel") ? footing(part, {}, { from: "seated", to, sets: "crouches" }) : footing(part, {}, { from: "begin", to, sets: null }),
    balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "still" }],
  });

  /** Down as `seated`, and then on the back, one region after the other. The seat, the three regions of the back, the heels and the toe pads bear the body. */
  const supine = (): floorWays.IWay => {
    const down: floorWays.IWay = seated();
    return {
      positions: [
        ...down.positions, { name: "rolls", arrives: 0.6, hips: legs({ y: -0.88, z: SEAT }), chest: legs({ z: SEAT - 0.235 }), arms: [30, 5], feet: [chestUp(leg(0.31))] }, { ...lying(), name: "supine", arrives: 0.6 },
      ],
      contacts: down.contacts,
      on: (part, to) => part === "lowerBack" ? lain(part, { from: "rolls", to, sets: "seated" }) : BACKS.includes(part) ? lain(part, { from: "supine", to, sets: "rolls" }) : down.on(part, to),
      balanced: down.balanced,
    };
  };

  /** Down as `plank`, and then on the whole front. The abdomen, the sternum and the toe pads bear the body. */
  const prone = (): floorWays.IWay => {
    const down: floorWays.IWay = plank();
    return {
      positions: [...down.positions, { ...flat(), name: "prone", arrives: 0.9 }],
      contacts: [...down.contacts, ...SIDES.map((side) => down.on(`${side}Palm`, "prone"))],
      on: (part, to) => FRONTS.includes(part) ? lain(part, { from: "prone", to, sets: "plank" }) : down.on(part, to),
      balanced: down.balanced,
    };
  };

  return { plank, front, fours, allFours, seated, sitting, supine, lying, prone, flat, chestUp, raised, lain, palm, tucked, knee };
}
export namespace floorWays {
  /** Who goes down, and where. */
  export interface IWho extends standsOn.IStanding {
    /** Id of the act, whose moments have the names of the positions. */
    readonly act: string;

    /** The level ground under the body as it stands, with `+Y` up and `+Z` ahead of it. */
    readonly ground: IAutoMovieFrameReference;

    /** A moment at which the skin lay where it stays. It stays where it came down when absent. */
    readonly lay?: IAutoMovieInstantReference;

    /** The foot that steps first where one steps after the other. The right one when absent. */
    readonly first?: AutoMovieBodySide;
  }

  /** How the body is at a moment. Places are counted from where the same part was when it stood. */
  export interface IPosition {
    readonly name: string;

    /** Seconds since the position before. */
    readonly arrives: number;

    /** What is added to the places of the hips and the chest, such as the way of a foot that they are over. Nothing when absent. */
    readonly over?: sized.IShift;

    /** Where the hips are. `null`, the weight and the feet say it. */
    readonly hips: sized.IShift | null;

    /** How far the chest is to the left and ahead. Over the hips when absent. `null`, joints say it. */
    readonly chest?: Omit<sized.IShift, "y"> | null;

    /** Position at which hips, chest and feet set out. They pass on from where they were led last when absent. */
    readonly sets?: string;

    /** Feet and other parts that are led. */
    readonly feet?: readonly IAutoMovieMotionPlacing[];

    /** Degrees at the shoulder and at the elbow of arms that nothing else leads. */
    readonly arms: readonly [swing: number, elbow: number];

    /** Hands that go to what they touch, and of which nothing more is said. */
    readonly hands?: Readonly<Partial<Record<AutoMovieBodySide, object>>>;
  }
  export type IPose = Omit<IPosition, "name" | "arrives">;

  /** A way down. */
  export interface IWay {
    /** The positions on the way. The last one has the name of the way. */
    readonly positions: readonly IPosition[];

    /** What touches on the way alone. */
    readonly contacts: readonly IContact[];

    /** What bears the body at the end of the way, until the position that is named. */
    readonly on: (part: string, to: string | null) => IContact;

    /** Where the weight is kept on the way. */
    readonly balanced: AutoMovieMotionPassage.ICourse["balanced"];
  }

  /** What may differ of a way into a front support. */
  export interface IPlank {
    /** Hips and chest as the palms come down, where they do not come to the ground. */
    readonly folds?: Pick<IPosition, "hips" | "chest">;

    /** Hips and chest between the two steps. */
    readonly passes?: Pick<IPosition, "hips" | "chest">;

    /** The body at the end. */
    readonly pose?: IPose;

    /** How far the feet go back, negative, and how far the soles are up in the middle of a step. */
    readonly back?: sized.ILength;
    readonly lift?: sized.ILength;

    /** Where the palms and the balls of the feet go. */
    readonly palms?: (side: AutoMovieBodySide, span: ISpan) => IContact;
    readonly toes?: (side: AutoMovieBodySide, span: ISpan) => IContact;
  }
}

const BACKS: readonly string[] = ["upperBack", "headBack"];
const FRONTS: readonly string[] = ["abdomen", "sternum"];

const FREE: NonNullable<floorWays.IPosition["hands"]> = { left: {}, right: {} };

/** Legs ahead of the feet to the palms, and to each side of the middle. */
const REACH: number = 0.54;
const PALMS: number = 0.24;

/** Legs by which the toes go back into a front support, and onto all fours. */
const BACK: number = -0.92;
const SHANK: number = -0.53;

/** Legs ahead to the knees on all fours and to where the seat comes down. */
const KNEES: number = 0.02;
const SEAT: number = -0.54;

/** The whole palm lies flat, and the forearm stands over it as it likes. */
const PALM: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(12), turnY: bounded(35), turnZ: bounded(12) };
