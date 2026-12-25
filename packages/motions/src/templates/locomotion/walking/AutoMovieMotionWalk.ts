import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { bodyOf } from "../../../internal/statement/bodyOf";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { SPREADS } from "../../../internal/whole-body/SPREADS";
import { beat } from "../../../internal/whole-body/beat";
import { foothold as treads } from "../../../internal/whole-body/foothold";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import type { sized } from "../../../internal/whole-body/sized";
import type { IAutoMovieMotionBody } from "../../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { roundOf } from "../../../internal/whole-body/roundOf";

type IBeat = AutoMovieMotionPassage.ICourse.IBeat;
type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * A person who stands walks over stated footfalls, on a level floor, up a slope, round corners,
 * sideways, back or over treads, and stands again.
 *
 * Step `n`, counted from 1, leaves the ground at `off<n>`, passes the other foot at `mid<n>` and
 * lands at `land<n>`, before which the person stands at `still`. All places are counted from where
 * the person stood when the act began, to the left, up and ahead.
 *
 * The body has the sites `leftSole` and `leftPalm` with their right partners, those of the parts of
 * a sole that a walk names, such as `leftHeel` and `leftToePads`, and the links `chest` and
 * `leftUpperArm`, or says which of its own take their place.
 */
export namespace AutoMovieMotionWalk {
  /** Where a person would stand over a foot: the middle below the hips, and degrees of the turn to the left. */
  export interface IPlace {
    readonly x?: number;
    readonly y?: number;
    readonly z?: number;
    readonly turn?: number;
  }

  /** One footfall. */
  export interface IStep extends IPlace {
    readonly side: AutoMovieBodySide;

    /** Seconds since the landing before, where they are others than those of the walk. */
    readonly seconds?: number;

    /** Seconds for which both feet stand before it, beside their share of the step. */
    readonly waits?: number;

    /** Legs by which this foot is up on its way, where they are others than those of the walk. */
    readonly lifts?: number;

    /** Degrees by which the ground rises there, the way the toes look. Level when absent. */
    readonly slope?: number;
  }

  /** The parts of a sole that bear. */
  export type ISolePart = "Sole" | "Heel" | "ToePads";

  /** One part of a sole on the ground while its foot stands. */
  export interface ITread {
    readonly part: ISolePart;

    /**
     * The share of the stand for which it bears: `first` until the other foot has landed, or to the
     * end under a foot that stays, `last` from when the other foot has left, and `still` before the
     * first step and after the last one. As long as the foot stands when absent.
     */
    readonly bears?: "first" | "last" | "still";

    /**
     * What it holds on the ground. When absent a whole sole rolls from the heel to the toes within
     * 15 degrees, and a part gives as much as its flesh and the joint over it.
     */
    readonly hold?: IAutoMovieDirections;
  }

  /** What the footfalls are counted in: legs of whoever walks, or metres of the scene where a tread or a thing says where they are. */
  export type IBy = "leg" | "scene";

  /** A walk. */
  export interface IWalk {
    /** Who walks. */
    readonly body: IAutoMovieMotionBody;
    readonly steps: readonly IStep[];
    readonly by: IBy;

    /** Seconds from one landing to the next. */
    readonly seconds: number;

    /**
     * Seconds of standing before, and seconds in which the weight then leaves the first foot. About
     * a third of a second when absent. 0 seconds of standing leave out the moment `still`, for a
     * person whom something else has borne until then.
     */
    readonly still?: number;
    readonly loads?: number;

    /**
     * Seconds after the last landing in which the hips rise over both feet and all parts of the
     * soles come down, until the moment `settled`. The hips are up as the last foot lands when absent.
     */
    readonly settles?: number;

    /**
     * Share of a step for which both feet bear: more in a slow, old or careful walk, less in a
     * brisk one. 0.22 when absent.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    readonly shared?: number;

    /** What of a sole bears, or its parts one by one. The whole sole when absent. */
    readonly on?: ISolePart | readonly [ITread, ...ITread[]];

    /** Degrees by which the toes point out at each landing more than they did in the stand, negative inward. 0 when absent. */
    readonly toes?: number;

    /** Legs by which a foot is up as it passes the other one, and by which it passes farther out. 0 aside when absent. */
    readonly lifts?: number;
    readonly passes?: number;

    /** Legs by which the hips are higher on the way, negative when lower. The feet alone decide when absent. */
    readonly lowers?: number;

    /** Legs by which hips whose height is stated are higher in the middle of a step than at a landing. 0.02 when absent. */
    readonly bobs?: number;

    /** How much lower the hips are besides, in what the footfalls are counted in, as over treads that are one below the other. 0 when absent. */
    readonly sinks?: number;

    /** Legs by which the chest is ahead of the hips. */
    readonly leans?: number;

    /** Arms by which the hands swing ahead and back, and to the side of the hips. `null`, another act says what they do. */
    readonly arms?: { readonly swings: number; readonly out?: number } | null;

    /** Bodies that the person carries. */
    readonly carries?: readonly string[];
  }

  /** The moment that places are counted from. */
  export interface IStood {
    /** When the body stands where all places are counted from. */
    readonly stood: IAutoMovieInstantReference;
  }

  /** What a course takes of a walk. */
  export interface IParts {
    /** The last one is the last landing, or `settled` where the walk states seconds for it. */
    readonly beats: readonly IBeat[];

    /** All feet, the last ones until a beat or to the end, each foot alike or by its side. */
    readonly contacts: (to: string | null | Readonly<Record<AutoMovieBodySide, string | null>>) => readonly IContact[];

    /** Where the hips are over the last footfalls, so many legs up. */
    readonly hips: (y: number) => IAutoMovieMotionPlacing;
    readonly balanced: AutoMovieMotionPassage.ICourse["balanced"];
  }

  /** The beats and the contacts of a walk. */
  export function parts({ body: person, stood: stoodAt, steps, by, seconds, still = 0.3, settles, on = "Sole", toes = 0, lifts = 0.055, passes = 0, loads = LOAD, shared = SHARED, lowers, bobs = 0.02, sinks = 0, leans = 0, arms = { swings: 0.28 }, carries = [] }: IWalk & IStood): IParts {
    const limbs = limbsOf(person);
    const leg = limbs.leg;
    const treaded: readonly ITread[] = typeof on === "string" ? [{ part: on }] : on;
    /** What of a foot is led through the air: the one part that bears, or the whole sole. */
    const led: ISolePart = treaded.length === 1 ? treaded[0]!.part : "Sole";
    /** The moments at which the first step begins and the person stands again. */
    const [begun, landed] = [still === 0 ? "begin" : "still", `land${steps.length}`];
    const over: string = settles === undefined ? landed : "settled";
    /** A place of the way from where a frame was at the begin. */
    const wayFrom = (frame: IAutoMovieFrameReference, { x, y, z }: Omit<Required<IPlace>, "turn">): IAutoMovieFrameReference => shifted(frame, limbs.ways(by, { x, y, z }));
    /** Where a foot stands after so many steps, and the step that brought it there, 0 for the begin. */
    const stood = (side: AutoMovieBodySide, after: number): readonly [place: Required<IPlace>, step: number] => {
      for (let index = after; index > 0; --index) {
        const { side: own, x = 0, y = 0, z = 0, turn = 0 } = steps[index - 1]!;
        if (own === side) return [{ x, y, z, turn }, index];
      }
      return [{ x: 0, y: 0, z: 0, turn: 0 }, 0];
    };
    const apart = limbs.stance;
    const between = (a: Required<IPlace>, b: Required<IPlace>, share: number): Required<IPlace> => {
      const mixed = (from: number, to: number): number => from + (to - from) * share;
      return { x: mixed(a.x, b.x), y: mixed(a.y, b.y), z: mixed(a.z, b.z), turn: mixed(a.turn, b.turn) };
    };
    /** The hips over a place, with a share of what they sink. Without a height the feet decide it. */
    const root = (place: Required<IPlace>, lower: number | undefined, sunk: number, aside: number = 0): IAutoMovieMotionPlacing => ({
      frame: onPart(person), in: wayFrom(held(onPart(person), stoodAt), { ...place, y: place.y - sunk * sinks }), place: { x: leg(aside), ...(lower === undefined ? {} : { y: leg(lower) }), z: 0 }, facing: normal(place.turn), spread: SPREADS.hips,
    });
    const trunk = (place: Required<IPlace>): readonly IAutoMovieMotionPlacing[] => (leans === 0 ? [] : [{
      frame: onPart(person, "chest"), in: wayFrom(held(onPart(person, "chest"), stoodAt), place), place: limbs.legs(roundOf({ z: leans }, place.turn)), spread: SPREADS.chest,
    }]);
    const middle = (after: number): Required<IPlace> => between(stood("left", after)[0], stood("right", after)[0], 0.5);
    const hands = (landed: AutoMovieBodySide, last: boolean): readonly IAutoMovieMotionPlacing[] => (arms === null ? [] : SIDES.map((side) => {
      const { swings, out = 0.41 } = arms;
      const z: number = 0.07 + (last ? 0 : side === landed ? -0.8 * swings : swings);
      // The arm hangs as low as it likes.
      return { frame: onPart(person, `${side}Palm`), in: onPart(person), place: limbs.arms({ x: out * outOf(side), z }), spread: SPREADS.hand };
    }));
    const raised = (side: AutoMovieBodySide, leaves: Required<IPlace>, to: Required<IPlace>, up: number): IAutoMovieMotionPlacing => {
      const [sole, half] = [onPart(person, `${side}${led}`), between(leaves, to, 0.5)];
      const [one, other] = [round(side, leaves.turn), round(side, to.turn)];
      const beside: IAutoMovieFrameReference = wayFrom(facing(held(sole, stoodAt)), { ...half, y: Math.max(leaves.y, to.y) });
      return {
        frame: sole, in: passes === 0 ? beside : shifted(beside, limbs.legs(roundOf({ x: passes * outOf(side) }, half.turn))),
        place: { x: apart((one.x + other.x) / 2), y: leg(up), z: apart((one.z + other.z) / 2) }, spread: SPREADS.sole,
      };
    };
    const beats = steps.flatMap(({ side, seconds: own = seconds, waits = 0, lifts: up = lifts }, before): readonly IBeat[] => {
      const [index, last] = [before + 1, before + 1 === steps.length];
      const [leaves, to] = [stood(side, before)[0], stood(side, index)[0]];
      const [left, comes] = [middle(before), middle(index)];
      const swings: number = ((1 - shared) * own) / 2;
      const [half, higher] = lowers === undefined ? [undefined, undefined] : [lowers / 2, lowers + bobs];
      const bearing: Required<IPlace> = stood(otherOf(side), before)[0];
      return [
        // From standing the weight goes over the foot that stays before the other one leaves.
        beat(`off${index}`, (index === 1 ? loads : shared * own) + waits, index === 1 ? { root: root(left, half, 0.5, -0.04 * outOf(side)), sets: begun } : waits > 0 ? { root: root(between(left, bearing, 0.4), lowers, 1), named: hands(side, true) } : {}),
        beat(`mid${index}`, swings, { root: root(between(left, comes, 0.5), higher, 1), named: [raised(side, leaves, to, up), ...trunk(between(left, comes, 0.5))] }),
        beat(`land${index}`, swings, { root: last && settles === undefined && led !== "ToePads" ? root(comes, 0, 0) : root(comes, lowers, 1), named: [...trunk(comes), ...hands(side, last)] }),
      ];
    });
    /** The step with which a foot leaves again, 0 where it stays. */
    const next = (side: AutoMovieBodySide, after: number): number => steps.findIndex(({ side: own }, index) => index >= after && own === side) + 1;
    /** What bears of a foot between a step that brought it there, 0 for the begin, and its leaving. */
    const stands = (side: AutoMovieBodySide, after: number, leaves: string | null): readonly IContact[] => {
      const [{ turn, ...place }, step] = [stood(side, after)[0], steps[after - 1]];
      const goes = { ...limbs.ways(by, place), turn, ...(step === undefined ? {} : { toes: outOf(side) * toes, slope: step.slope ?? 0 }) };
      const lands: string = after === 0 ? "begin" : `land${after}`;
      const follows: AutoMovieBodySide | undefined = steps[after]?.side;
      const bearing = ({ part, bears, hold = part === "Sole" ? treads.WALKED : undefined }: ITread): readonly IContact[] => {
        const down = (from: string, to: string | null, sets: string | null = null): IContact =>
          treads({ body: person, stood: stoodAt, part: `${side}${part}`, goes, about: "body", ...(hold === undefined ? {} : { hold }), span: { from, to, sets } });
        /** Once the person stands again. */
        const rests = (): IContact => down(over, leaves, over === landed ? null : landed);
        switch (bears) {
          case undefined: return [down(lands, leaves)];
          case "first": return [down(lands, next(side, after) === 0 || follows === side ? leaves : `land${after + 1}`)];
          case "last": return [after === 0 || follows === side ? down(lands, leaves) : follows === undefined ? rests() : down(`off${after + 1}`, leaves, lands)];
          case "still": return [...(after === 0 ? [down(lands, "off1")] : []), ...(next(side, after) > 0 ? [] : [rests()])];
        }
      };
      return treaded.flatMap(bearing);
    };
    return {
      beats: [...(still === 0 ? [] : [beat("still", still)]), ...beats, ...(settles === undefined ? [] : [beat("settled", settles, { root: root(middle(steps.length), 0, 0) })])],
      contacts: (to) => {
        const until = (side: AutoMovieBodySide, after: number): string | null => (next(side, after) > 0 ? `off${next(side, after)}` : to === null || typeof to === "string" ? to : to[side]);
        return [
          ...SIDES.flatMap((side) => stands(side, 0, until(side, 0))),
          ...steps.flatMap(({ side }, before) => stands(side, before + 1, until(side, before + 1))),
        ];
      },
      hips: (y) => root(middle(steps.length), y, 0), balanced: [{ bodies: [bodyOf.id(person), ...carries], from: "begin", to: still === 0 ? "off1" : "still" }, { bodies: [bodyOf.id(person), ...carries], from: over, to: null }],
    };
  }

  /** A whole foot where somebody stands who has gone to a place and turned there. */
  export function foothold(
    side: AutoMovieBodySide, { turn, ...place }: IPlace, span: Pick<IContact, "from" | "to" | "sets">,
    { by, body, stood }: Pick<IWalk, "by" | "body"> & IStood,
  ): IContact {
    return treads({ body, stood, part: `${side}Sole`, goes: { ...limbsOf(body).ways(by, place), turn }, about: "body", hold: treads.WALKED, span });
  }

  /** A foot in the air is beside the middle too, so it goes round with a turn: shares of the distance between both feet. */
  function round(side: AutoMovieBodySide, turn: number): Record<"x" | "z", number> {
    const own: number = outOf(side) / 2;
    const { x, z } = roundOf({ x: own }, turn);
    return { x: x - own, z };
  }

  /**
   * Walk. The feet stay where they came to until the staging ends.
   *
   * @returns The act with the moments of the steps, `begin` and `end`.
   */
  export function walk({ id, location, from, until, stood = from, ...way }: IWalk & IAutoMovieMotionStart & Partial<IStood>): IAutoMovieStagingGroup {
    const { beats: [first, ...others], contacts, balanced } = parts({ ...way, stood });
    return AutoMovieMotionPassage.course({ id, location, from, ...(until === undefined ? {} : { until }), beats: [first!, ...others], contacts: contacts(null), balanced });
  }

  /** A way over places that a scene states: up a step, over a gap, round a corner or behind something that moves. */
  export interface IMarks extends IAutoMovieMotionStart, Partial<IStood> {
    readonly body: IAutoMovieMotionBody;

    /**
     * The steps in order.
     *
     * @minItems 1
     */
    readonly marks: readonly [IMark, ...IMark[]];

    /** Seconds from one landing to the next, where no step waits. */
    readonly seconds: number;

    /**
     * Share of such a step for which both feet bear. 0.22 when absent.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    readonly shared?: number;

    /** What bears both feet at the begin. The ground on which they stood when absent. */
    readonly ground?: IAutoMovieFrameReference;

    /** Where a sole is at the begin, on something that moves. Where it stood when absent. */
    readonly rests?: (side: AutoMovieBodySide) => IAutoMovieFrameReference;
  }

  /** One step onto a place. */
  export interface IMark {
    readonly side: AutoMovieBodySide;

    /** Where the middle of the sole comes to, with `+Y` up and `+Z` the way the toes look. */
    readonly to: IAutoMovieFrameReference;

    /** Seconds for which both feet stand before it. */
    readonly waits?: number;

    /** How far the foot is above the middle of both places as it passes. About a twentieth of a leg when absent. */
    readonly lift?: sized.ILength;

    /** Share of the way from the other foot to this one at which the hips are when it lands. A half when absent. */
    readonly leans?: number;
  }

  /**
   * Put one foot after the other on stated places. A foot stays where it landed until it leaves again.
   *
   * @returns The act with the moments `begin`, `off1`, `mid1` and `land1` and so on for each step, and `end`.
   */
  export function onMarks({ id, location, from, until, body, stood = from, marks, seconds, shared = SHARED, ground, rests }: IMarks): IAutoMovieStagingGroup {
    const soleOf = (side: AutoMovieBodySide): IAutoMovieFrameReference => onPart(body, `${side}Sole`);
    /** Where a foot stands before a step. */
    const before = (side: AutoMovieBodySide, index: number): IAutoMovieFrameReference => marks.slice(0, index).filter((step) => step.side === side).at(-1)?.to ?? rests?.(side) ?? facing(held(soleOf(side), stood));
    const next = (side: AutoMovieBodySide, index: number): string | null => {
      const later: number = marks.findIndex((step, at) => at >= index && step.side === side);
      return later < 0 ? null : `off${later + 1}`;
    };
    const mixed = (a: IAutoMovieFrameReference, b: IAutoMovieFrameReference, share: number = 0.5): IAutoMovieFrameReference => ({ type: "between", members: [{ frame: a, weight: 1 - share }, { frame: b, weight: share }] });
    const swing: number = ((1 - shared) * seconds) / 2;
    return AutoMovieMotionPassage.course({
      id, location, from, ...(until === undefined ? {} : { until }),
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "off1" }, { bodies: [bodyOf.id(body)], from: `land${marks.length}`, to: null }],
      beats: [
        beat("off1", marks[0].waits ?? LOAD),
        ...marks.flatMap(({ side, to, waits = shared * seconds, lift = limbsOf(body).leg(0.055), leans }, index) => [
          ...(index === 0 ? [] : [beat(`off${index + 1}`, waits)]),
          beat(`mid${index + 1}`, swing, { sets: `off${index + 1}`, named: [{ frame: soleOf(side), in: mixed(before(side, index), to), place: { x: 0, y: lift, z: 0 }, spread: SPREADS.sole }] }),
          beat(`land${index + 1}`, swing, { root: { frame: onPart(body), in: mixed(before(otherOf(side), index), to, leans), place: { x: 0, z: 0 }, facing: 0, spread: SPREADS.over } }),
        ]),
      ],
      contacts: [
        ...SIDES.map((side): IContact => {
          const span = { from: "begin", to: next(side, 0), sets: null };
          return ground === undefined ? treads({ body, stood, part: `${side}Sole`, span }) : { a: ground, b: soleOf(side), hold: keptFrom(stood), ...span };
        }),
        ...marks.map(({ side, to }, index): IContact => ({ a: to, b: soleOf(side), hold: treads.WALKED, from: `land${index + 1}`, to: next(side, index + 1), sets: null })),
      ],
    });
  }

  /** Seconds from the begin to a landing on a mark, the last one when no number is stated. */
  export function marksLast({ marks, seconds, shared = SHARED }: Pick<IMarks, "seconds" | "shared"> & { readonly marks: readonly Pick<IMark, "waits">[] }, count: number = marks.length): number {
    return marks.slice(0, count).reduce((sum, { waits }, index) => sum + (waits ?? (index === 0 ? LOAD : shared * seconds)) + (1 - shared) * seconds, 0);
  }

  /** A flight of stairs before somebody, metres of the scene. */
  export interface IStairs {
    readonly count: number;
    readonly riser: number;
    readonly tread: number;

    /** Metres ahead from the middle of the soles to the first nosing. */
    readonly front: number;

    /** Whether the way goes down from the landing. */
    readonly down?: boolean;

    /** Whether both feet come to each tread. One foot does when absent, and the other one closes up on the last. */
    readonly each?: boolean;

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieBodySide;
  }

  /** The steps over a flight of stairs, with the middle of a sole over the middle of each tread, and how the body goes with them. */
  export function stairs({ count, riser, tread, front, down = false, each = false, first = "right" }: IStairs): Pick<IWalk, "steps" | "by" | "seconds" | "lowers" | "sinks" | "lifts" | "leans"> {
    const treads = Array.from({ length: count }, (_, index) => ({ y: (down ? -1 : 1) * (index + 1) * riser, z: front + (index + 0.5) * tread }));
    const places = each ? treads.flatMap((place) => [place, place]) : [...treads, treads.at(-1)!];
    return {
      steps: places.map((place, index) => ({ ...place, side: (index % 2 === 0) === (first === "left") ? "left" as const : "right" as const })),
      // Both feet are a riser apart, so a leg does not reach the hips of a person who stands upright over the middle.
      by: "scene", seconds: 0.85, lowers: each ? -0.01 : -0.04, sinks: riser / 2, lifts: 0.055, leans: down ? 0 : 0.055,
    };
  }

  /** Seconds from the begin to the last landing. */
  export function lasts({ steps, seconds, still = 0.3, loads = LOAD, shared = SHARED }: Pick<IWalk, "steps" | "seconds" | "still" | "loads" | "shared">): number {
    return steps.reduce((sum, { seconds: own = seconds, waits = 0 }, index) => sum + waits + (index === 0 ? loads + (1 - shared) * own : own), still);
  }

  /** Where the hips are at the end: over the middle of both feet. */
  export function ends(steps: readonly IStep[]): Required<IPlace> {
    const { side, ...last } = steps.at(-1)!;
    const other: IPlace = [...steps].reverse().find((step) => step.side !== side) ?? {};
    const mean = (of: keyof IPlace): number => ((last[of] ?? 0) + (other[of] ?? 0)) / 2;
    return { x: mean("x"), y: mean("y"), z: mean("z"), turn: mean("turn") };
  }

  /** Further steps, counted from where the first ones ended and along the same axes. The feet go on in turn. */
  export function then(steps: readonly IStep[], more: readonly IStep[]): readonly IStep[] {
    const { x = 0, y = 0, z = 0, turn = 0, side } = steps.at(-1)!;
    return [...steps, ...more.map((step, index): IStep => ({
      ...step, x: x + (step.x ?? 0), y: y + (step.y ?? 0), z: z + (step.z ?? 0), turn: turn + (step.turn ?? 0), side: (index % 2 === 0) === (side === "left") ? "right" : "left",
    }))];
  }

  /** A way over the floor. */
  export interface IWay {
    /** Corners behind the begin. */
    readonly points: readonly [IPlace, ...IPlace[]];

    /** How far a step goes, about. */
    readonly step: number;

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieBodySide;

    /** Degrees to which the person faces all the way, and at the end. Along the way when absent. */
    readonly faces?: number;
    readonly ends?: number;

    /** Whether the second foot closes up to the first one each time, as in a way to the side. */
    readonly closes?: boolean;
  }

  /** Even steps along corners. The person turns on the spot where the way begins or ends in another direction than the one faced. */
  export function along({ points, step, first = "right", faces, ends, closes = false }: IWay): readonly IStep[] {
    const corners: readonly { readonly x: number; readonly z: number }[] = [{ x: 0, z: 0 }, ...points.map(({ x = 0, z = 0 }) => ({ x, z }))];
    const lengths: readonly number[] = corners.slice(1).map(({ x, z }, index) => Math.hypot(x - corners[index]!.x, z - corners[index]!.z));
    const whole: number = lengths.reduce((sum, length) => sum + length, 0);
    const count: number = Math.max(1, Math.round(whole / step));
    const placeAt = (metres: number): Required<Omit<IPlace, "y">> => {
      let [index, rest] = [0, metres];
      while (index < lengths.length - 1 && rest > lengths[index]!) rest -= lengths[index++]!;
      const [from, to] = [corners[index]!, corners[index + 1]!];
      const share: number = lengths[index] === 0 ? 0 : rest / lengths[index]!;
      return { x: from.x + (to.x - from.x) * share, z: from.z + (to.z - from.z) * share, turn: faces ?? Math.atan2(to.x - from.x, to.z - from.z) / RADIANS };
    };
    const places = Array.from({ length: count }, (_, index) => placeAt(((index + 1) * whole) / count));
    const way = closes ? places.flatMap((place) => [place, place]) : [...places, places.at(-1)!];
    const [begin, last] = [placeAt(0), places.at(-1)!];
    const all = [...onTheSpot({ x: 0, z: 0, turn: 0 }, begin.turn, SHARP), ...way, ...(ends === undefined ? [] : onTheSpot(last, ends, 0))];
    // Turns go on from each other without a jump of a whole one.
    let turned = 0;
    return all.map(({ turn, ...place }, index) => {
      turned += normal(turn - turned);
      return { ...place, turn: turned, side: (index % 2 === 0) === (first === "left") ? "left" : "right" };
    });
  }

  /** Steps on the spot, each of no more than an eighth of a turn, and one that closes. */
  export function turns(degrees: number, first: AutoMovieBodySide = degrees < 0 ? "right" : "left"): readonly IStep[] {
    return onTheSpot({ x: 0, z: 0, turn: 0 }, degrees, 0).map((place, index) => ({ ...place, side: (index % 2 === 0) === (first === "left") ? "left" : "right" }));
  }

  function onTheSpot(place: Required<Omit<IPlace, "y">>, turn: number, ignores: number): readonly Required<Omit<IPlace, "y">>[] {
    const whole: number = normal(turn - place.turn);
    if (Math.abs(whole) <= ignores) return [];
    const count: number = Math.max(1, Math.ceil(Math.abs(whole) / 45));
    const each = Array.from({ length: count }, (_, index) => ({ ...place, turn: place.turn + (whole * (index + 1)) / count }));
    return [...each, each.at(-1)!];
  }
}

/** Seconds in which the weight leaves the first foot, and the share of a step for which both feet bear, where the author states none. */
const LOAD: number = 0.35;
const SHARED: number = 0.22;

/** Degrees that the first step of a way takes along. */
const SHARP: number = 50;
const RADIANS: number = Math.PI / 180;

/** The same turn between minus and plus half a whole one. */
function normal(degrees: number): number {
  return Math.atan2(Math.sin(degrees * RADIANS), Math.cos(degrees * RADIANS)) / RADIANS;
}
