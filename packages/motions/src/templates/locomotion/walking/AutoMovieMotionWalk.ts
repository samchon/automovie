import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingCoursePoints,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { at } from "../../../internal/statement/at";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { HANGING } from "../../../internal/whole-body/HANGING";
import { armBends } from "../../../internal/whole-body/armBends";
import { legBend } from "../../../internal/whole-body/legBend";
import { spreadsOf } from "../../../internal/whole-body/spreadsOf";
import { beat } from "../../../internal/whole-body/beat";
import { foothold as treads } from "../../../internal/whole-body/foothold";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import type { sized } from "../../../internal/whole-body/sized";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import type { IAutoMovieMotionBase } from "../../../primitives/act/IAutoMovieMotionBase";
import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { WALK_TRUNK } from "../../../internal/whole-body/WALK_TRUNK";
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

    /** What of a sole bears on this step, where it differs from the walk. */
    readonly on?: ISolePart | readonly [ITread, ...ITread[]];

    /** How far the trunk turns on this step, where it differs from the walk. `null`, no turn. */
    readonly trunk?: ITrunk | null;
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
     * What it holds on the ground, where that is another thing than what the walk states for all
     * parts. When neither states it, a whole sole rolls from the heel to the toes within 15 degrees,
     * and a part gives as much as its flesh and the joint over it.
     */
    readonly hold?: IAutoMovieDirections;
  }

  /** Degrees by which the pelvis and the chest turn about the upright to each side of the way. */
  export interface ITrunk {
    readonly pelvis: number;
    readonly chest: number;
  }

  /**
   * Half of the ranges through which the pelvis and the seventh vertebra of the chest turned about
   * the upright in a pass, 5.2 and 14.6 degrees, as the means of 201 people at 5 km/h. Both are at
   * their greatest close to a landing, against each other.
   */
  export const TRUNK: ITrunk = WALK_TRUNK;

  /** How a foot rolls heel-to-toes, and toes-to-heel on a way back. */
  export const ROLLS: readonly [ITread, ...ITread[]] = [{ part: "Heel", bears: "first" }, { part: "ToePads", bears: "last" }];
  export const BACK: readonly [ITread, ...ITread[]] = [{ part: "ToePads", bears: "first" }, { part: "Heel", bears: "last" }];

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

    /**
     * What of a sole bears, or its parts one by one. When absent a foot rolls from the heel to the
     * pads of the toes ({@link ROLLS}); pass {@link BACK} on a walk or step that goes back.
     */
    readonly on?: ISolePart | readonly [ITread, ...ITread[]];

    /** What each part of a sole holds on the ground that states nothing of its own. */
    readonly hold?: IAutoMovieDirections;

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

    /**
     * How far the trunk turns against the legs. At a landing the pelvis is ahead on the side of the
     * foot that lands and the chest on the other one. Not turned when absent or `null`; pass
     * {@link TRUNK} for the measured means, or state another turn on a step that differs. The head
     * goes along, unless a look holds it.
     */
    readonly trunk?: ITrunk | null;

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
  export function parts({ body: person, stood: stoodAt, steps, by, seconds, still = 0.3, settles, on, hold: holds, toes = 0, lifts = 0.055, passes = 0, loads = LOAD, shared = SHARED, lowers, bobs = 0.02, sinks = 0, leans = 0, arms = { swings: 0.28 }, trunk = null, carries = [] }: IWalk & IStood): IParts {
    const limbs = limbsOf(person);
    const spreads = spreadsOf(person);
    const { massOver } = standsOn({ body: person, stood: stoodAt });
    const leg = limbs.leg;
    const stancePivot: IAutoMovieFrameReference = {
      type: "aligned",
      place: { type: "between", members: [{ frame: held(onPart(person, "leftSole"), stoodAt), weight: 1 }, { frame: held(onPart(person, "rightSole"), stoodAt), weight: 1 }] },
      attitude: held(onPart(person), stoodAt),
    };
    const anyChest: boolean = (trunk?.chest ?? 0) !== 0 || steps.some((step) => (step.trunk?.chest ?? 0) !== 0);
    const treadsOf = (value: IWalk["on"]): readonly ITread[] | undefined => (typeof value === "string" ? [{ part: value }] : value);
    const stated: readonly ITread[] | undefined = treadsOf(on);
    /** What of a foot is led through the air: the one part that bears, or the whole sole. */
    const led: ISolePart = stated?.length === 1 ? stated[0]!.part : "Sole";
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
    const between = (a: Required<IPlace>, b: Required<IPlace>, share: number): Required<IPlace> => {
      const mixed = (from: number, to: number): number => from + (to - from) * share;
      return { x: mixed(a.x, b.x), y: mixed(a.y, b.y), z: mixed(a.z, b.z), turn: mixed(a.turn, b.turn) };
    };
    /** The parts of a sole that bear after so many steps. Before the first one both feet stand as it asks for. */
    const treadsOn = (after: number): readonly ITread[] => {
      const step: IStep | undefined = steps[Math.max(after, 1) - 1];
      return treadsOf(step?.on) ?? stated ?? ROLLS;
    };
    /** The hips over a place, with a share of what they sink and turned to the left. Without a height the feet decide it. */
    const root = (place: Required<IPlace>, lower: number | undefined, sunk: number, left: number = 0): IAutoMovieMotionPlacing => ({
      frame: onPart(person), in: wayFrom(held(onPart(person), stoodAt), { ...place, y: place.y - sunk * sinks }), place: { x: 0, ...(lower === undefined ? {} : { y: leg(lower) }), z: 0 }, facing: normal(place.turn + left), spread: spreads.hips,
    });
    /** Hips facing the way, with only an optional chosen height so the bearing sole decides where they sit. */
    const facingAt = (place: Required<IPlace>, lower: number | undefined, sunk: number): IAutoMovieMotionPlacing => ({
      frame: onPart(person), in: wayFrom(held(onPart(person), stoodAt), { ...place, y: place.y - sunk * sinks }), ...(lower === undefined ? {} : { place: { y: leg(lower) } }), facing: normal(place.turn), spread: spreads.hips,
    });
    /** The chest, whose place only a lean states and whose turn only one against the legs. */
    const chest = (place: Required<IPlace>, left: number = 0, turns: boolean = anyChest): readonly IAutoMovieMotionPlacing[] => (leans === 0 && !turns ? [] : [{
      frame: onPart(person, "chest"), in: wayFrom(held(onPart(person, "chest"), stoodAt), place),
      ...(leans === 0 ? {} : { place: limbs.legs(roundOf({ z: leans }, place.turn)) }), ...(!turns ? {} : { facing: normal(place.turn + left) }), spread: spreads.chest,
    }]);
    /** Where the person stands the chest is over the hips again, if it has turned. */
    const straight = (place: Required<IPlace>): readonly IAutoMovieMotionPlacing[] => (!anyChest ? [] : chest(place, 0, true));
    const middle = (after: number): Required<IPlace> => between(stood("left", after)[0], stood("right", after)[0], 0.5);
    const swingAngle = (share: number): number =>
      AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.asin(AutoMovieGeometryMath.clamp(share, -1, 1)));
    const hanging: readonly IAutoMovieMotionBend[] = arms === null ? [] : SIDES.flatMap((side) => armBends({ body: person, side }, HANGING));
    /** Arm swing as joint bends when no lateral width is authored, or palm goals with a joint base warm-start when `out` is stated. */
    const armSwing = (landed: AutoMovieBodySide, last: boolean, ramp: number): {
      readonly named: readonly IAutoMovieMotionPlacing[];
      readonly bends: readonly IAutoMovieMotionBend[];
      readonly joints: readonly IAutoMovieMotionBase[];
    } => {
      if (arms === null) return { named: [], bends: [], joints: [] };
      if (last) return { named: [], bends: hanging, joints: [] };
      const { swings: reach, out } = arms;
      const swingOf = (side: AutoMovieBodySide): number => 0.07 + (side === landed ? -0.8 * reach : reach);
      if (out === undefined) {
        return {
          named: [],
          bends: SIDES.flatMap((side) => armBends({ body: person, side }, [swingAngle(swingOf(side)), HANGING[1]])),
          joints: [],
        };
      }
      return {
        named: SIDES.map((side) => ({
          frame: onPart(person, `${side}Palm`),
          in: onPart(person),
          place: limbs.arms({ x: out * outOf(side), z: swingOf(side) }),
          spread: spreads.hand,
        })),
        bends: [],
        joints: [{
          body: bodyOf.id(person),
          pace: { type: "eased" },
          ramp,
          keys: [{
            before: 0,
            values: [
              { of: bodyOf.part(person, "leftUpperArm"), axis: "x", value: swingAngle(swingOf("left")) },
              { of: bodyOf.part(person, "leftLowerArm"), axis: "flexion", value: HANGING[1] },
              { of: bodyOf.part(person, "rightUpperArm"), axis: "x", value: swingAngle(swingOf("right")) },
              { of: bodyOf.part(person, "rightLowerArm"), axis: "flexion", value: HANGING[1] },
            ],
          }],
        }],
      };
    };
    /** Two-link warm-start for a leg lifted by `up` legs, starting the solver off the straight-leg singularity. */
    const legBase = (side: AutoMovieBodySide, up: number, ramp: number): readonly IAutoMovieMotionBase[] => {
      const { upper, lower } = legBend(up);
      return [{
        body: bodyOf.id(person),
        pace: { type: "eased" },
        ramp,
        keys: [{ before: 0, values: [{ of: bodyOf.part(person, `${side}UpperLeg`), axis: "flexion", value: upper }, { of: bodyOf.part(person, `${side}LowerLeg`), axis: "flexion", value: lower }] }],
      }];
    };
    const raised = (side: AutoMovieBodySide, leaves: Required<IPlace>, to: Required<IPlace>, up: number): IAutoMovieMotionPlacing => {
      const [sole, half] = [onPart(person, `${side}${led}`), between(leaves, to, 0.5)];
      const targetPivot: IAutoMovieFrameReference = shifted(
        wayFrom(stancePivot, { ...half, y: Math.max(leaves.y, to.y) }),
        undefined,
        half.turn === 0 ? undefined : turnedBy("y", half.turn),
      );
      const carried: IAutoMovieFrameReference = {
        type: "carried", frame: facing(held(sole, stoodAt)), from: stancePivot, to: targetPivot,
      };
      return {
        frame: sole, in: carried,
        place: { x: passes === 0 ? 0 : leg(passes * outOf(side)), y: leg(up), z: 0 }, spread: spreads.sole,
      };
    };
    const beats = steps.flatMap(({ side, seconds: own = seconds, waits = 0, lifts: up = lifts, trunk: ownTrunk }, before): readonly IBeat[] => {
      const [index, last] = [before + 1, before + 1 === steps.length];
      const [leaves, to] = [stood(side, before)[0], stood(side, index)[0]];
      const [left, comes] = [middle(before), middle(index)];
      const swings: number = ((1 - shared) * own) / 2;
      const [half, higher] = lowers === undefined ? [undefined, undefined] : [lowers / 2, lowers + bobs];
      const staysOver = massOver({ [`${otherOf(side)}Sole`]: 1 }, carries);
      const stepTrunk: ITrunk | null = ownTrunk !== undefined ? ownTrunk : trunk;
      const { pelvis, chest: shoulders } = (last && settles === undefined) || stepTrunk === null ? { pelvis: 0, chest: 0 } : stepTrunk;
      const sign: number = outOf(side);
      const arm = armSwing(side, last, swings);
      return [
        // From standing the weight goes over the foot that stays before the other one leaves.
        beat(`off${index}`, (index === 1 ? loads : shared * own) + waits, index === 1 ? { root: facingAt(left, half, 0.5), named: [staysOver], sets: begun } : waits > 0 ? { root: facingAt(left, lowers, 1), named: [staysOver, ...straight(left)], ...(hanging.length === 0 ? {} : { bends: hanging }) } : {}),
        beat(`mid${index}`, swings, { root: root(between(left, comes, 0.5), higher, 1), named: [raised(side, leaves, to, up), ...chest(between(left, comes, 0.5))], joints: legBase(side, up, swings) }),
        beat(`land${index}`, swings, { root: last && settles === undefined && led !== "ToePads" ? root(comes, 0, 0) : root(comes, lowers, 1, -sign * pelvis), named: [...chest(comes, sign * shoulders, anyChest), ...arm.named], ...(arm.bends.length === 0 ? {} : { bends: arm.bends }), joints: arm.joints }),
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
      const bearing = ({ part, bears, hold = holds ?? (part === "Sole" ? treads.WALKED : undefined) }: ITread): readonly IContact[] => {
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
      return treadsOn(after).flatMap(bearing);
    };
    return {
      beats: [...(still === 0 ? [] : [beat("still", still)]), ...beats, ...(settles === undefined ? [] : [beat("settled", settles, { root: root(middle(steps.length), 0, 0), named: straight(middle(steps.length)) })])],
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

  /**
   * Walk. The feet stay where they came to until the staging ends.
   *
   * @returns The act with the moments of the steps, `begin` and `end`.
   */
  export function walk({ id, location, from, until, stood = from, ...way }: IWalk & IAutoMovieMotionStart & Partial<IStood>): IAutoMovieStagingGroup {
    const { beats: [first, ...others], contacts, balanced } = parts({ ...way, stood });
    return AutoMovieMotionPassage.course({ id, location, from, ...(until === undefined ? {} : { until }), beats: [first!, ...others], contacts: contacts(null), balanced });
  }

  /** Joint-space warm-start of a leg over one cycle pass, in degrees. */
  export interface ILimb {
    /** Knee flexion in mid-swing. */
    readonly swing: number;

    /** Knee flexion at landing and lift-off, keeping the leg off its straight singularity. 5 when absent. */
    readonly stance?: number;

    /** Seconds over which the base takes over from the pose before. Half a step when absent. */
    readonly ramp?: number;
  }

  /** Even steps ahead or back, for an act that takes the steps of whoever carries, pushes or leads something. */
  export interface ICycle extends IStood, Pick<IWalk, "body" | "by" | "seconds" | "shared" | "on" | "hold"> {
    /** How far ahead of the other foot each one lands, negative for a way back. */
    readonly step: number;

    /**
     * Number of steps.
     *
     * @minimum 2
     * @multipleOf 2
     */
    readonly count: number;

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieBodySide;

    /** Legs by which the hips are higher on the way, negative when lower. -0.035 when absent. */
    readonly lowers?: number;

    /** Metres by which a foot goes straight up before it swings and comes straight down. */
    readonly lifts: number;

    /** Joint-space warm-start of each leg over one pass, keeping the knee off its straight singularity. Pass `null` to omit. */
    readonly limb?: ILimb | null;
  }

  /**
   * The same step again and again, by a person who has stood until then. Foot number `n`, counted
   * from 1, lands `n` steps ahead, and both feet stay where they came to until the staging ends,
   * one step apart. It lasts one step longer than their number, and nothing turns the trunk, since
   * the hands of such an act are on what it moves.
   */
  export function cycle({ body, stood, by, step, count, seconds, first = "right", shared = SHARED, on = ROLLS, hold: holds, lowers = -0.035, lifts, limb }: ICycle): Omit<AutoMovieMotionPassage.ISteps, keyof IAutoMovieMotionStart> {
    const limbs = limbsOf(body);
    const spreads = spreadsOf(body);
    const root: IAutoMovieFrameReference = held(onPart(body), stood);
    const treaded: readonly ITread[] = typeof on === "string" ? [{ part: on }] : on;
    /** A part of a sole on the ground, so many steps ahead of where it stood. */
    const down = (side: AutoMovieBodySide, { part, hold = holds ?? (part === "Sole" ? treads.WALKED : undefined) }: ITread, gone: number): Pick<IContact, "a" | "b" | "hold"> => {
      const { a, b, hold: kept } = treads({ body, stood, part: `${side}${part}`, goes: limbs.ways(by, { z: gone * step }), ...(hold === undefined ? {} : { hold }), span: { from: "begin", to: null, sets: null } });
      return { a, b, hold: kept };
    };
    /** The share of a pass at which a foot lands. It leaves at the end of the pass, and the other one is half a pass later. */
    const lands: number = (1 - shared) / 2;
    const kneeBase = (side: AutoMovieBodySide): AutoMovieMotionPassage.ISteps.ILimb | null => {
      if (limb === null) return null;
      const stance: number = limb?.stance ?? legBend.STANCE;
      const swing: number = limb?.swing ?? legBend(lifts, legBend.HUMAN_LINKS, stance).lower;
      const knee: string = bodyOf.part(body, `${side}LowerLeg`);
      const atKnee = (share: number, value: number): AutoMovieMotionPassage.ISteps.ILimb.IKey =>
        ({ share, values: [{ of: knee, axis: "flexion", value }] });
      return {
        body: bodyOf.id(body),
        pace: { type: "eased" },
        ramp: limb?.ramp ?? seconds / 2,
        keys: [atKnee(0, stance), atKnee(lands / 2, swing), atKnee(lands, stance), atKnee(1, stance)],
      };
    };
    const foot = (side: AutoMovieBodySide, phase: number, gone: number): AutoMovieMotionPassage.ISteps.IEnd => {
      const [heel, ...others] = treaded.filter(({ bears }) => bears !== "still").map((tread): AutoMovieMotionPassage.ISteps.IStand => {
        const [late, early] = [tread.bears === "last", tread.bears === "first"];
        // Only what lands first comes from above, and only what leaves last goes up.
        return { ...down(side, tread, gone), from: late ? 0.5 : lands, to: early ? 0.5 + lands : 1, begin: { over: 0, ...(late ? {} : { clear: lifts }) }, end: { over: 0, ...(early ? {} : { clear: lifts }) } };
      });
      return { id: side, phase, contacts: [heel!, ...others], hangs: false, limb: kneeBase(side) };
    };
    const other: AutoMovieBodySide = otherOf(first);
    const point = (steps: number): IAutoMovieStagingCoursePoints.IPoint => ({ place: ORIGIN, shift: { x: 0, y: limbs.leg(lowers), ...limbs.ways(by, { z: steps * step }) } });
    return {
      // The first swing of each foot sets out from its stand beside the passes.
      ends: [foot(first, 0, 1), foot(other, 0.5, 2)], period: { least: 2 * seconds, most: 2 * seconds }, count: count / 2,
      shift: { in: root, by: { position: ORIGIN, rotation: LEVEL }, shift: limbs.ways(by, { z: 2 * step }) },
      beside: treaded.flatMap((tread): readonly AutoMovieMotionPassage.IContact[] => {
        const early: boolean = tread.bears === "first";
        // What leaves first leaves the foot that stays as the other one lands, and stays down after the last landing.
        const leaves: number = tread.bears === "still" ? LEAVES : early ? (1 - shared) * seconds : seconds + LEAVES;
        const rests: number = early ? shared * seconds : 0;
        return [
          { ...down(first, tread, 0), from: at("begin"), to: at("begin", LEAVES) }, { ...down(other, tread, 0), from: at("begin"), to: at("begin", leaves) },
          { ...down(first, tread, count - 1), from: at("end", -seconds - rests), to: null }, { ...down(other, tread, count), from: at("end", -rests), to: null },
        ];
      }),
      carrier: {
        course: { type: "points", frame: onPart(body), in: root, attitude: { type: "keyed", keys: [{ at: at("begin"), rotation: LEVEL }] }, points: [point(0), point(count - 0.5)] },
        pace: { type: "eased" }, tolerance: { distance: spreads.sole.distance, angle: 5 },
      },
      balanced: [],
    };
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

    /** Where each sole is at the begin, on something that moves. Where it stood when absent. */
    readonly rests?: Readonly<Partial<Record<AutoMovieBodySide, IAutoMovieFrameReference>>>;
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
    const spreads = spreadsOf(body);
    const soleOf = (side: AutoMovieBodySide): IAutoMovieFrameReference => onPart(body, `${side}Sole`);
    /** Where a foot stands before a step. */
    const before = (side: AutoMovieBodySide, index: number): IAutoMovieFrameReference => marks.slice(0, index).filter((step) => step.side === side).at(-1)?.to ?? rests?.[side] ?? facing(held(soleOf(side), stood));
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
          beat(`mid${index + 1}`, swing, { sets: `off${index + 1}`, named: [{ frame: soleOf(side), in: mixed(before(side, index), to), place: { x: 0, y: lift, z: 0 }, spread: spreads.sole }] }),
          beat(`land${index + 1}`, swing, { root: { frame: onPart(body), in: mixed(before(otherOf(side), index), to, leans), place: { x: 0, z: 0 }, facing: 0, spread: spreads.over } }),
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
  export function stairs({ count, riser, tread, front, down = false, each = false, first = "right" }: IStairs): Pick<IWalk, "steps" | "by" | "seconds" | "on" | "lifts" | "leans"> {
    const treads = Array.from({ length: count }, (_, index) => ({ y: (down ? -1 : 1) * (index + 1) * riser, z: front + (index + 0.5) * tread }));
    const places = each ? treads.flatMap((place) => [place, place]) : [...treads, treads.at(-1)!];
    return {
      steps: places.map((place, index) => ({ ...place, side: (index % 2 === 0) === (first === "left") ? "left" as const : "right" as const })),
      by: "scene", seconds: 0.85, on: "Sole", lifts: 0.055, leans: down ? 0 : 0.055,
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

  /** One leg of a way over the floor, with its stated count of steps. */
  export interface ILeg extends IPlace {
    /**
     * Number of steps along this leg from the corner before it.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly steps: number;

    /**
     * Steps on the spot to turn into this leg before setting out on it. 0 when absent.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly turns?: number;
  }

  /** A way over the floor. */
  export interface IWay {
    /** Legs in order behind the begin. */
    readonly legs: readonly [ILeg, ...ILeg[]];

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieBodySide;

    /** Degrees to which the person faces all the way. Along each leg when absent. */
    readonly faces?: number;

    /** Turn on the spot at the end: degrees to face and number of turning steps. Absent, none. */
    readonly ends?: { readonly degrees: number; readonly steps: number };

    /** Whether the second foot closes up to the first one each time, as in a way to the side. */
    readonly closes?: boolean;
  }

  /** Even steps along stated legs, with stated steps on the spot at corners or at the end. */
  export function along({ legs, first = "right", faces, ends, closes = false }: IWay): readonly IStep[] {
    let at: Required<Omit<IPlace, "y">> = { x: 0, z: 0, turn: 0 };
    const all: Required<Omit<IPlace, "y">>[] = [];
    for (let legIndex = 0; legIndex < legs.length; ++legIndex) {
      const { x = 0, z = 0, steps: count, turns: spot = 0 } = legs[legIndex]!;
      const heading: number = faces ?? AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(x - at.x, z - at.z));
      if (spot > 0) {
        if (legIndex > 0 && !closes) all.push(at);
        all.push(...onTheSpot(at, heading, spot));
      }
      const places = Array.from({ length: count }, (_, index) => {
        const share: number = (index + 1) / count;
        return { x: at.x + (x - at.x) * share, z: at.z + (z - at.z) * share, turn: heading };
      });
      all.push(...(closes ? places.flatMap((place) => [place, place]) : places));
      at = places.at(-1)!;
    }
    if (!closes) all.push(at);
    if (ends !== undefined) all.push(...onTheSpot(at, ends.degrees, ends.steps));
    // Turns go on from each other without a jump of a whole one.
    let turned = 0;
    return all.map(({ turn, ...place }, index) => {
      turned += normal(turn - turned);
      return { ...place, turn: turned, side: (index % 2 === 0) === (first === "left") ? "left" : "right" };
    });
  }

  /** Stated steps on the spot through `degrees`, and one that closes. */
  export function turns(degrees: number, count: number, first: AutoMovieBodySide = degrees < 0 ? "right" : "left"): readonly IStep[] {
    if (count <= 0) return [];
    const each = Array.from({ length: count }, (_, index) => ({ x: 0, z: 0, turn: (degrees * (index + 1)) / count }));
    return [...each, each.at(-1)!].map((place, index) => ({ ...place, side: (index % 2 === 0) === (first === "left") ? "left" : "right" }));
  }

  function onTheSpot(place: Required<Omit<IPlace, "y">>, turn: number, count: number): readonly Required<Omit<IPlace, "y">>[] {
    if (count <= 0) return [];
    const whole: number = normal(turn - place.turn);
    const each = Array.from({ length: count }, (_, index) => ({ ...place, turn: place.turn + (whole * (index + 1)) / count }));
    return [...each, each.at(-1)!];
  }
}

/** Seconds in which the weight leaves the first foot, and the share of a step for which both feet bear, where the author states none. */
const LOAD: number = 0.35;
const SHARED: number = 0.22;

/** Seconds after which the foot that goes first leaves the ground of even steps. */
const LEAVES: number = 0.05;

/** The same turn between minus and plus half a whole one. */
function normal(degrees: number): number {
  return AutoMovieGeometryMath.shortestDegrees(degrees);
}
