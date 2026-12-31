import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";
import { PASSAGE } from "../statement/PASSAGE";
import { ZERO } from "../statement/ZERO";
import { bodyOf } from "../statement/bodyOf";
import { bounded } from "../statement/bounded";
import { sharedNumber } from "../statement/sharedNumber";
import { sum } from "../statement/sum";
import { HANGING } from "./HANGING";
import type { IArm } from "./IArm";
import { SIDES } from "./SIDES";
import type { beatsOf } from "./beatsOf";
import type { floorWays } from "./floorWays";
import { foothold } from "./foothold";
import { limbsBent } from "./limbsBent";
import { limbsOf } from "./limbsOf";
import { otherOf } from "./otherOf";
import { spreadsOf } from "./spreadsOf";
import { standsOn } from "./standsOn";
import { tilted } from "./tilted";

const { on: onPart, facing } = AutoMovieMotionFrame;

/**
 * Ways of a body from standing into a crouch and onto one knee or both, and up again.
 *
 * How far a foot steps back is a share of a leg that the author gives, and how low the body comes is
 * said by its knees. A knee bends by about 140 degrees and an ankle up by little more than ten, so
 * who crouches low stands on the balls of the feet.
 */
export function kneelWays({ body, stood, ground }: kneelWays.IWho) {
  const { legs } = limbsOf(body);
  const { footing, footRaised } = standsOn({ body, stood, supportFrame: ground });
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
    { low, braced, seconds: { lowers, holds, rises } }: kneelWays.ICrouch,
  ): kneelWays.IWay => {
    const pose = typeof low === "string" ? LOWS[low] : low;
    const { flat } = pose;
    const knee = sharedNumber("@Passage/knee", pose.knee);
    const leans = sharedNumber("@Passage/lean", pose.leans);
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
      arms: braced ? HANGING : AHEAD,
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
    { side, on, leans: slope, form, braced, seconds: { step, lower, settle, hold, load, follows, rest }, rises }: kneelWays.IKneel,
  ): kneelWays.IWay => {
    const leans = sharedNumber("@Passage/lean", slope);
    // The way there and back, and both feet as they stand apart, refer to one form.
    const back = sharedNumber("@Passage/form.back", form.back);
    const share = sharedNumber("@Passage/form.share", form.share);
    const halfBack = sum({ value: back, factor: [0.5, -1] });
    const other: AutoMovieBodySide = otherOf(side);
    const above: IPose = {
      bears: { [`${other}Sole`]: 1 },
      hips: null,
      arms: HANGING,
    };
    const apart: IPose = {
      bears: { [`${other}Sole`]: sum(1, { value: share, factor: -1 }), [`${side}ToePads`]: share },
      hips: null,
      arms: HANGING,
    };
    const swing: IPose = {
      ...above,
      feet: [footRaised(side, legs({ y: sharedNumber("@Passage/form.steps", form.steps), z: halfBack }))],
    };
    /** Upright thighs under a trunk that leans, so the hips are bent by as much. */
    const upright = (
      knees: readonly AutoMovieBodySide[],
      lean: IAutoMovieStagingNumber,
    ): IPose => ({
      hips: null,
      leans: lean,
      bends: limbsBent({ hip: lean }, knees),
      arms: [lean, OUT],
    });
    const down: IPose = upright([side], 0);
    const last: IPose = {
      ...(on === "one" ? down : on === "both" ? upright(SIDES, leans) : { hips: null, leans, bends: limbsBent({ knee: FOLDED }), arms: [leans, OUT] }),
      ...(!braced ? {} : laid(on === "one" ? [other] : SIDES)),
    };
    // The weight goes over the first knee while the other foot leaves the ground.
    const shifting: IPose = {
      ...upright([side], leans),
      bears: { [`${side}Knee`]: 1 },
    };
    const passing: IPose = {
      ...shifting,
      feet: [footRaised(other, legs({ y: sharedNumber("@Passage/form.follows", form.follows), z: halfBack }))],
    };
    const midpoint = (from: string, to: string): IAutoMovieInstantReference => ({
      type: "between", from: PASSAGE.at(from), to: PASSAGE.at(to), share: 0.5,
    });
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
      { ...footing(`${one}ToePads`, legs({ z: sum({ value: back, factor: -1 }) }), { from: toes, to: toeEnd, sets: null }), hold: KNELT },
      // It comes down where the shank over its toes lets it.
      { a: ground, b: onPart(body, `${one}Knee`), hold: { ...KNEE, x: kept(from), y: ZERO, z: kept(from) }, from, to: kneeEnd, sets },
    ];
    return {
      positions: [
        { ...above, name: "load", arrives: load },
        { ...swing, name: "out", arrives: midpoint("load", "back") },
        { ...apart, name: "back", after: "load", arrives: step },
        { ...down, name: "down", arrives: lower },
        ...(on === "one" ? [] : [
          { ...shifting, name: "shifts", arrives: follows }, { ...passing, name: "passes", arrives: follows },
          { ...upright(SIDES, leans), name: "second", arrives: follows },
        ]),
        { ...last, name: "settled", arrives: settle }, ...(hold === 0 ? [] : [{ ...last, name: "kept", arrives: hold }]),
        ...(!bothRise ? [] : [
          { ...shifting, name: "shiftsUp", arrives: follows }, { ...passing, name: "passesUp", arrives: follows },
          { ...down, name: "plants", arrives: follows },
        ]),
        ...(!rises ? [] : [
          { ...apart, name: "up", arrives: lower },
          { ...swing, name: "returns", arrives: midpoint("up", "home") },
          { ...above, name: "home", after: "up", arrives: step },
          { name: "rest", arrives: rest, hips: {}, arms: HANGING },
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
        { bodies: [bodyOf.id(body)], from: "begin", to: "load" },
        { bodies: [bodyOf.id(body)], from: "down", to: on === "one" ? (rises ? ends : null) : "shifts" },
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

  /** A position whose duration may span a passing beat. */
  export interface IPosition extends beatsOf.IPosition {
    readonly arms: IArm<IAutoMovieStagingNumber>;
  }

  /** A way down, and up again where it is asked for. */
  export interface IWay extends Pick<floorWays.IWay, "contacts" | "balanced"> {
    readonly positions: readonly IPosition[];
  }

  /** A crouch. */
  export interface ICrouch {
    /** A named crouch, or knee flexion and forward lean in degrees with the heels down (`flat`) or raised. */
    readonly low: keyof typeof LOWS | { readonly flat: boolean; readonly knee: IAutoMovieStagingNumber; readonly leans: IAutoMovieStagingNumber };

    /** Whether the hands lie on the thighs. Else the arms hang ahead. */
    readonly braced: boolean;

    /** Seconds down, of the rest and up again. `null`, the body stays down. */
    readonly seconds: {
      readonly lowers: AutoMovieMotionWhen;
      readonly holds: AutoMovieMotionWhen;
      readonly rises: AutoMovieMotionWhen | null;
    };
  }

  /** How the feet go on the way onto the knees and up again. Lengths are legs of whoever kneels. */
  export interface IForm {
    /** How far behind its stand a foot steps back. */
    readonly back: IAutoMovieStagingNumber;

    /** How high the first foot passes over the ground on its way back and home. */
    readonly steps: IAutoMovieStagingNumber;

    /** How high the other foot passes behind the first knee. */
    readonly follows: IAutoMovieStagingNumber;

    /** Share of the mass over the toe pads of the foot that has stepped back. The rest is over the other sole. */
    readonly share: IAutoMovieStagingNumber;
  }

  /** The form of an unhurried kneel. Chosen, not measured. */
  export const FORM: Readonly<Record<keyof IForm, number>> = { back: 0.95, steps: 0.065, follows: 0.16, share: 0.4 };

  /** A kneel. */
  export interface IKneel {
    /** The knee that comes down first. */
    readonly side: AutoMovieBodySide;

    /** On one knee, upright on both, or back over the heels. */
    readonly on: "one" | "both" | "heels";

    /** Degrees by which the trunk leans ahead on both knees. On one knee it stays upright. */
    readonly leans: IAutoMovieStagingNumber;

    /** Step back, passing heights and weight between the feet, such as `FORM`. */
    readonly form: IForm;

    /** Whether the hands lie on the thighs. Else they hang. */
    readonly braced: boolean;

    /**
     * Seconds of the step back, descent to the first knee, settling and rest.
     * Each step uses one duration with a passing pose halfway through it.
     * The return step and rise use `step` and `lower` as new occurrences.
     */
    readonly seconds: {
      readonly step: IAutoMovieStagingNumber;
      readonly lower: IAutoMovieStagingNumber;
      readonly settle: IAutoMovieStagingNumber;
      readonly hold: IAutoMovieStagingNumber;

      /** The first shift of weight. */
      readonly load: IAutoMovieStagingNumber;

      /** Each beat of the second knee on the way down and up. No beat takes it on one knee. */
      readonly follows: IAutoMovieStagingNumber;

      /** The last shift of weight on rising. No beat takes it when the body stays down. */
      readonly rest: IAutoMovieStagingNumber;
    };

    /** Whether the body stands up again. Else it stays down. */
    readonly rises: boolean;
  }
}
type IContact = AutoMovieMotionPassage.ICourse.IContact;

type IPose = Omit<kneelWays.IPosition, "name" | "arrives" | "after">;

/** Degrees of a knee that is folded as far as it goes. */
const FOLDED: number = 140;

/** Degrees of the knees and of the trunk, and whether the heels stay down. */
const LOWS = {
  half: { knee: 75, leans: 45, flat: true },
  seat: { knee: 120, leans: 30, flat: false },
  deep: { knee: FOLDED, leans: 20, flat: false },
} as const;

/** Degrees by which an arm stands off the side, and an arm that hangs ahead of a crouch. */
const OUT: number = 5;
const AHEAD = [35, OUT] as const;

/** How far a knee tilts on the ground as the thigh over it moves. */
const KNEE: IAutoMovieDirections = tilted(35);

/** What the toe pads of somebody who kneels hold. They roll less than those of a support or a curtsy, `foothold.TUCKED`. */
const KNELT: IAutoMovieDirections = { ...foothold.TUCKED, turnZ: bounded(10) };
