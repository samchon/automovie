import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieNumberSum,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { PASSAGE } from "../statement/PASSAGE";
import { ZERO } from "../statement/ZERO";
import { bodyOf } from "../statement/bodyOf";
import { bounded } from "../statement/bounded";
import { facing } from "../statement/facing";
import { onPart } from "../statement/onPart";
import { sum } from "../statement/sum";
import { HANGING } from "./HANGING";
import { SIDES } from "./SIDES";
import type { floorWays } from "./floorWays";
import { foothold } from "./foothold";
import { limbsBent } from "./limbsBent";
import { limbsOf } from "./limbsOf";
import { otherOf } from "./otherOf";
import { spreadsOf } from "./spreadsOf";
import { standsOn } from "./standsOn";
import { tilted } from "./tilted";

/**
 * Ways of a body from standing into a crouch and onto one knee or both, and up again.
 *
 * How far a foot steps back is a share of a leg, and how low the body comes is said by its knees,
 * all of them chosen. A knee bends by about 140 degrees and an ankle up by little more than ten, so
 * who crouches low stands on the balls of the feet.
 */
export function kneelWays({ body, stood, ground }: kneelWays.IWho) {
  const { legs } = limbsOf(body);
  const { footing, footRaised } = standsOn({ body, stood });
  const spreads = spreadsOf(body);

  /** Palms on the front of their thighs, as far along them as the arms reach. */
  const laid = (sides: readonly AutoMovieBodySide[]): Pick<IPose, "feet"> => ({
    feet: sides.map((side) => ({
      frame: onPart(body, `${side}Palm`),
      in: facing(onPart(body, `${side}ThighFront`)),
      place: { x: 0, y: 0 },
      spread: spreads.laid,
    })),
  });
  const kept = (from: string) => ({
    type: "kept",
    at: PASSAGE.at(from),
  }) as const;
  const foot = (
    side: AutoMovieBodySide,
    span: Pick<IContact, "from" | "to" | "sets">,
  ): readonly IContact[] => [
    footing(`${side}Heel`, {}, span),
    footing(`${side}ToePads`, {}, span),
  ];

  /** The hips sink between bent knees, stay and come up again: `lowest`, `kept` and `stood`. */
  const crouch = (
    { low, braced = true, seconds: { lowers, holds, rises } }: kneelWays.ICrouch,
  ): kneelWays.IWay => {
    const { flat, knee, leans } = LOWS[low];
    // Keep the footprint in the support frame as the deck moves. A heel
    // that comes back down returns to the same mark as at the stand.
    const mark = { type: "kept", at: stood } as const;
    const onDeck = (
      side: AutoMovieBodySide,
      part: "Heel" | "ToePads",
      to: string | null = null,
      from: string = "begin",
      sets: string | null = null,
    ): IContact => ({
      a: ground, b: onPart(body, side + part), from, to, sets,
      hold: { ...foothold.HOLDS[part], x: mark, z: mark },
    });
    const down: IPose = {
      hips: null,
      leans,
      bends: limbsBent({ knee }),
      arms: braced ? HANGING : [35, 5],
      ...(braced ? laid(SIDES) : {}),
    };
    return {
      positions: [{ ...down, name: "lowest", arrives: lowers }, ...(holds === 0 ? [] : [{ ...down, name: "kept", arrives: holds }]), ...(rises === null ? [] : [{ name: "stood", arrives: rises, hips: {}, arms: HANGING }])],
      contacts: SIDES.flatMap((side): readonly IContact[] => [
        onDeck(side, "ToePads"),
        onDeck(side, "Heel", flat ? null : "still"),
        ...(flat || rises === null ? [] : [onDeck(side, "Heel", null, "stood", holds === 0 ? "lowest" : "kept")]),
      ]),
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: null }],
    };
  };

  /**
   * One foot steps back and its knee comes to the ground, at `down`. The other knee may follow, at
   * `second`, and the hips may go back over the heels. The body has settled at `settled` and rests
   * until `kept`. When it rises, it stands again at `rest`.
   */
  const kneel = (
    { side, on, leans = 0, braced = true, seconds, rises = false }: kneelWays.IKneel,
  ): kneelWays.IWay => {
    const other: AutoMovieBodySide = otherOf(side);
    const arms = [leans, 5] as const;
    const above: IPose = {
      bears: { [`${other}Sole`]: 1 },
      hips: null,
      arms: HANGING,
    };
    const apart: IPose = {
      bears: { [`${other}Sole`]: 0.6, [`${side}ToePads`]: 0.4 },
      hips: null,
      arms: HANGING,
    };
    const swing: IPose = {
      ...above,
      feet: [footRaised(side, legs({ y: 0.065, z: HALF_BACK }))],
    };
    /** Upright thighs under a trunk that leans, so the hips are bent by as much. */
    const upright = (
      knees: readonly AutoMovieBodySide[],
      lean: number,
    ): IPose => ({
      hips: null,
      leans: lean,
      bends: limbsBent({ hip: lean }, knees),
      arms: [lean, 5],
    });
    const down: IPose = upright([side], 0);
    const last: IPose = {
      ...(on === "one" ? down : on === "both" ? upright(SIDES, leans) : { hips: null, leans, bends: limbsBent({ knee: FOLDED }), arms }),
      ...(!braced ? {} : laid(on === "one" ? [other] : SIDES)),
    };
    // The weight goes over the first knee while the other foot leaves the ground.
    const shifting: IPose = {
      ...upright([side], leans),
      bears: { [`${side}Knee`]: 1 },
    };
    const passing: IPose = {
      ...shifting,
      feet: [footRaised(other, legs({ y: 0.16, z: HALF_BACK }))],
    };
    const { step, lower, settle, hold } = seconds;
    const halfStep: IAutoMovieNumberSum<IAutoMovieStagingNumber> = sum({ value: step, factor: 0.5 });
    const ends: string = hold === 0 ? "settled" : "kept";
    // Coming up from both knees reverses the transfer. Keep the first knee down
    // until the other foot is flat again, then rise as from a single knee.
    const bothRise: boolean = on !== "one" && rises;
    const knelt = (
      one: AutoMovieBodySide,
      from: string,
      sets: string,
      toes: string,
      kneeEnd: string | null,
      toeEnd: string | null,
    ): readonly IContact[] => [
      { ...footing(`${one}ToePads`, legs({ z: BACK }), { from: toes, to: toeEnd, sets: null }), hold: KNELT },
      // It comes down where the shank over its toes lets it.
      { a: ground, b: onPart(body, `${one}Knee`), hold: { ...tilted(35), x: kept(from), y: ZERO, z: kept(from) }, from, to: kneeEnd, sets },
    ];
    return {
      positions: [
        { ...above, name: "load", arrives: LOAD }, { ...swing, name: "out", arrives: halfStep }, { ...apart, name: "back", arrives: halfStep }, { ...down, name: "down", arrives: lower },
        ...(on === "one" ? [] : [
          { ...shifting, name: "shifts", arrives: FOLLOWS }, { ...passing, name: "passes", arrives: FOLLOWS },
          { ...upright(SIDES, leans), name: "second", arrives: FOLLOWS },
        ]),
        { ...last, name: "settled", arrives: settle }, ...(hold === 0 ? [] : [{ ...last, name: "kept", arrives: hold }]),
        ...(!bothRise ? [] : [
          { ...shifting, name: "shiftsUp", arrives: FOLLOWS }, { ...passing, name: "passesUp", arrives: FOLLOWS },
          { ...down, name: "plants", arrives: FOLLOWS },
        ]),
        ...(!rises ? [] : [
          { ...apart, name: "up", arrives: lower }, { ...swing, name: "returns", arrives: halfStep }, { ...above, name: "home", arrives: halfStep },
          { name: "rest", arrives: 0.4, hips: {}, arms: HANGING },
        ]),
      ],
      contacts: [
        ...foot(side, { from: "begin", to: "load", sets: null }),
        ...knelt(side, "down", "back", "back", rises ? (bothRise ? "plants" : ends) : null, rises ? "up" : null),
        ...(rises ? foot(side, { from: "home", to: null, sets: null }) : []),
        ...foot(other, { from: "begin", to: on === "one" ? null : "shifts", sets: null }),
        ...(on === "one" ? [] : knelt(other, "second", "shifts", "second", bothRise ? "shiftsUp" : null, bothRise ? "shiftsUp" : null)),
        ...(bothRise ? foot(other, { from: "plants", to: null, sets: null }) : []),
      ],
      balanced: [
        { bodies: [bodyOf.id(body)], from: "begin", to: "load" }, { bodies: [bodyOf.id(body)], from: "down", to: on === "one" ? ends : "shifts" },
        ...(on === "one" ? [] : [{ bodies: [bodyOf.id(body)] as const, from: "second", to: bothRise ? "shiftsUp" : null }]),
        ...(rises ? [{ bodies: [bodyOf.id(body)] as const, from: "home", to: null }] : []),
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

  /** A way down, and up again where it is asked for. */
  export interface IWay extends Pick<floorWays.IWay, "contacts" | "balanced"> {
    readonly positions: readonly floorWays.IPosition<AutoMovieMotionWhen>[];
  }

  /** A crouch. */
  export interface ICrouch {
    /** Half way with flat feet, as low as a seat, or as low as the knees let the hips come. */
    readonly low: keyof typeof LOWS;

    /** Whether the hands lie on the thighs. They do when absent, else the arms hang ahead. */
    readonly braced?: boolean;

    /** Seconds down, of the rest and up again. `null`, the body stays down. */
    readonly seconds: {
      readonly lowers: AutoMovieMotionWhen;
      readonly holds: AutoMovieMotionWhen;
      readonly rises: AutoMovieMotionWhen | null;
    };
  }

  /** A kneel. */
  export interface IKneel {
    /** The knee that comes down first. */
    readonly side: AutoMovieBodySide;

    /** On one knee, upright on both, or back over the heels. */
    readonly on: "one" | "both" | "heels";

    /** Degrees by which the trunk leans ahead on both knees. 0 when absent. */
    readonly leans?: number;

    /** Whether the hands lie on the thighs. They do when absent, else they hang. */
    readonly braced?: boolean;

    /**
     * Seconds of the step back, down to the first knee, until the body has settled, and of the rest
     * there. `step` and `lower` (when rising) are used on both halves, so a drawn number is drawn
     * once `per: "body"`.
     */
    readonly seconds: Readonly<Record<"step" | "lower" | "settle" | "hold", IAutoMovieStagingNumber>>;

    /** Whether the body stands up again. It stays down when absent. */
    readonly rises?: boolean;
  }
}
type IContact = AutoMovieMotionPassage.ICourse.IContact;

type IPose = floorWays.IPose;

/** Degrees of a knee that is folded as far as it goes. */
const FOLDED: number = 140;

/** Degrees of the knees and of the trunk, and whether the heels stay down. */
const LOWS = {
  half: { knee: 75, leans: 45, flat: true },
  seat: { knee: 120, leans: 30, flat: false },
  deep: { knee: FOLDED, leans: 20, flat: false },
} as const;

/** Seconds of the first shift of the weight, and of each of the three beats in which the second knee follows. */
const LOAD: number = 0.3;
const FOLLOWS: number = 0.2;

/** Legs ahead to where a foot steps back, and half of it. */
const BACK: number = -0.95;
const HALF_BACK: IAutoMovieNumberSum = sum({ value: BACK, factor: 0.5 });

/** What the toe pads of somebody who kneels hold. They roll less than those of a support or a curtsy, `foothold.TUCKED`. */
const KNELT: IAutoMovieDirections = { ...foothold.TUCKED, turnZ: bounded(10) };
