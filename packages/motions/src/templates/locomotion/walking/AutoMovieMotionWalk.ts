import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieNumberSum,
  IAutoMovieRigidTransform,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { footfallsOf } from "../../../internal/locomotion/footfallsOf";
import { standingAt } from "../../../internal/locomotion/standingAt";
import { walkHelpers } from "../../../internal/locomotion/walkHelpers";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { onPart } from "../../../internal/statement/onPart";
import { sharedFrame } from "../../../internal/statement/sharedFrame";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { sum } from "../../../internal/statement/sum";
import { WALK_TRUNK } from "../../../internal/whole-body/WALK_TRUNK";
import { beat } from "../../../internal/whole-body/beat";
import { foothold } from "../../../internal/whole-body/foothold";
import { otherOf } from "../../../internal/whole-body/otherOf";
import type { sized } from "../../../internal/whole-body/sized";
import { spreadsOf } from "../../../internal/whole-body/spreadsOf";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IBeat = AutoMovieMotionPassage.ICourse.IBeat;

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
  /**
   * An animated flat walk declared either by explicit root/step poses or by total
   * distance, step count and duration (resolved via general `Posture.phase`).
   */
  export type IFlat = IFlat.IPosed | IFlat.ITravel;
  export namespace IFlat {
    /** Explicit per-step root placements with fixed leg poses. */
    export interface IPosed extends IAutoMovieMotionStart {
      /** A rig with a flexion axis at each upper leg, lower leg and foot. */
      readonly body: IAutoMovieMotionBody;
      /** Ordered swings, including the step that brings the feet together. */
      readonly steps: readonly [IFlat.IStep, ...IFlat.IStep[]];
      /** Time and local root placement at rest after the last landing. */
      readonly settle: IKeyed["settle"];
    }

    /** Distance-and-step-count declarative walk resolved against the actual rig and support frame. */
    export interface ITravel extends IAutoMovieMotionStart {
      /** Who walks. */
      readonly body: IAutoMovieMotionBody;
      /** Total forward distance along the starting heading in metres. */
      readonly distance: IAutoMovieStagingNumber;
      /**
       * Number of steps (including the closing step).
       *
       * @minimum 1
       * @multipleOf 1
       */
      readonly steps: number;
      /** Total duration across all steps and settling in seconds. */
      readonly duration: IAutoMovieStagingNumber;
      /** Foot that moves first. Defaults to `"left"`. */
      readonly first?: AutoMovieBodySide;
      /** Optional stationary or moving support frame to walk on. */
      readonly support?: IAutoMovieFrameReference;
      /** Optional swing clearance height in metres. Defaults to `0.08`. */
      readonly lift?: IAutoMovieStagingNumber;
    }

    /** Root placements relative to the starting frame at release, passing and landing. */
    export interface IStep extends Omit<IKeyed.IStep, "swing"> {
      /** Foot leaving the ground. */
      readonly side: AutoMovieBodySide;
      /** Seconds to release from the previous landing or start, then to passing, then to landing. */
      readonly seconds: Readonly<Record<"off" | "mid" | "land", number>>;
    }
  }

  /**
   * Animate a flat walk declaratively.
   *
   * - With `{ distance, steps, duration }`, lowers to {@link AutoMovieMotionPosture.phase}
   *   so the general engine resolves stride scaling, foot planting, moving-support tracking,
   *   pelvis reach ceiling, and closed-form two-bone leg IK against the actual rig.
   * - With explicit `{ steps: IStep[], settle }`, plays the authored root and leg poses.
   */
  export function flat(props: IFlat): IAutoMovieStagingGroup {
    if ("distance" in props) {
      const {
        body,
        distance,
        steps: count,
        duration,
        first = "left",
        support,
        lift = 0.08,
        ...start
      } = props;
      const bodyId: string = bodyOf.id(body);
      const chainOf = (side: AutoMovieBodySide) => ({
        upper: bodyOf.part(body, `${side}UpperLeg`),
        bend: bodyOf.part(body, `${side}LowerLeg`),
        end: bodyOf.part(body, `${side}Foot`),
        pole: { x: 0, y: 0, z: 1 },
        sites: [bodyOf.part(body, `${side}Sole`)] as readonly [string, ...string[]],
      });
      const leftChain = chainOf("left");
      const rightChain = chainOf("right");
      const second: AutoMovieBodySide = otherOf(first);
      const beatFor = (swing: AutoMovieBodySide, isClosing: boolean) => {
        const stance: AutoMovieBodySide = otherOf(swing);
        const swingUpper: string = swing === "left" ? leftChain.upper : rightChain.upper;
        const swingSite: string = swing === "left" ? leftChain.sites[0] : rightChain.sites[0];
        const stanceUpper: string = stance === "left" ? leftChain.upper : rightChain.upper;
        const stanceSite: string = stance === "left" ? leftChain.sites[0] : rightChain.sites[0];
        const swayX: number = stance === "left" ? 0.025 : -0.025;
        const offYaw: number = swing === "left" ? -3 : 3;
        const landYaw: number = swing === "left" ? 4 : -4;
        const landAdvance: number = isClosing ? 0.5 : 1;
        return {
          weight: 1,
          advance: landAdvance,
          keys: [
            {
              name: "off",
              phase: 0.2,
              root: { progress: 0.15, offset: { x: swayX, y: -0.015 }, yaw: offYaw },
              targets: [
                { chain: stanceUpper, site: stanceSite, mode: "plant" as const },
                { chain: swingUpper, site: swingSite, mode: "plant" as const },
              ],
            },
            {
              name: "mid",
              phase: 0.6,
              root: { progress: isClosing ? 0.275 : 0.55, offset: { x: swayX, y: 0.01 }, yaw: 0 },
              targets: [
                { chain: stanceUpper, site: stanceSite, mode: "plant" as const },
                { chain: swingUpper, site: swingSite, mode: "swing" as const, progress: 0.5, lift },
              ],
            },
            {
              name: "land",
              phase: 1,
              root: { progress: landAdvance, offset: { x: 0, y: -0.015 }, yaw: landYaw },
              targets: [
                { chain: stanceUpper, site: stanceSite, mode: "plant" as const },
                { chain: swingUpper, site: swingSite, mode: "plant" as const, progress: landAdvance },
              ],
            },
          ] as const,
        };
      };
      return AutoMovieMotionPosture.phase({
        ...start,
        body: bodyId,
        ...(support !== undefined ? { support } : {}),
        duration,
        travel: distance,
        chains: [leftChain, rightChain],
        repeat: {
          count,
          cycle: [beatFor(first, false), beatFor(second, false)],
          last: [beatFor(first, true), beatFor(second, true)],
        },
        settle: {
          weight: 0.4,
          advance: 0,
          keys: [
            {
              name: "settled",
              phase: 1,
              root: { progress: 0, offset: { x: 0, y: 0 }, yaw: 0 },
              targets: [
                { chain: leftChain.upper, site: leftChain.sites[0], mode: "plant" },
                { chain: rightChain.upper, site: rightChain.sites[0], mode: "plant" },
              ],
            },
          ],
        },
      });
    }
    const { body, steps, ...start } = props;
    type Leg = readonly [hip: number, knee: number, ankle: number];
    const straight: Leg = [0, 0, 0];
    const forward: Leg = [15, 0, -15];
    const back: Leg = [-15, 0, 15];
    const raised: Leg = [30, 60, 30];
    const pose = (left: Leg, right: Leg): IKeyed["standing"] => [
      { of: bodyOf.part(body, "leftUpperLeg"), axis: "flexion", value: left[0] },
      { of: bodyOf.part(body, "leftLowerLeg"), axis: "flexion", value: left[1] },
      { of: bodyOf.part(body, "leftFoot"), axis: "flexion", value: left[2] },
      { of: bodyOf.part(body, "rightUpperLeg"), axis: "flexion", value: right[0] },
      { of: bodyOf.part(body, "rightLowerLeg"), axis: "flexion", value: right[1] },
      { of: bodyOf.part(body, "rightFoot"), axis: "flexion", value: right[2] },
    ];
    const standing = pose(straight, straight);
    const passing = { left: pose(raised, straight), right: pose(straight, raised) };
    const landing = { left: pose(forward, back), right: pose(back, forward) };
    const [first, ...rest] = steps.map(({ side, seconds, off, mid, land }, index): IKeyed.IStep => ({
      off, mid, land,
      swing: {
        off: { seconds: seconds.off, values: index === 0 ? standing : landing[steps[index - 1]!.side] },
        mid: { seconds: seconds.mid, values: passing[side] },
        land: { seconds: seconds.land, values: index === steps.length - 1 ? standing : landing[side] },
      },
    }));
    return keyed({ ...start, body: bodyOf.id(body), standing, steps: [first!, ...rest] });
  }

  /** A flat walk animated in the body's starting frame. */
  export interface IKeyed extends IAutoMovieMotionStart {
    readonly body: string;
    /** Joint values at rest before departure and after settling. */
    readonly standing: AutoMovieMotionPosture.IBase["initial"];
    /** Reuse the same left and right swings at successive root placements. */
    readonly steps: readonly [IKeyed.IStep, ...IKeyed.IStep[]];
    /** Time from the closing landing to rest, and the final root. */
    readonly settle: Pick<AutoMovieMotionPosture.IBase.IPose, "seconds" | "place">;
  }
  export namespace IKeyed {
    /** Release, passing and landing. Each duration starts at the preceding key. */
    export type ISwing = Readonly<Record<"off" | "mid" | "land",
      Pick<AutoMovieMotionPosture.IBase.IPose, "seconds" | "values">>>;

    /** Root placements from the beginning of the walk, in metres and unit rotations. */
    export interface IStep {
      readonly swing: ISwing;
      readonly off: IAutoMovieRigidTransform;
      readonly mid: IAutoMovieRigidTransform;
      readonly land: IAutoMovieRigidTransform;
    }
  }

  /**
   * Play an authored walk as one continuous base. Both feet stand until each
   * `off1`, `off2`, …, then the swinging leg passes at `mid1` and lands at
   * `land1`, and likewise for later steps. The last landing leads to `settled`.
   * These are animation cues. Use {@link walk} for required floor contacts.
   */
  export function keyed({ standing, steps, settle, ...start }: IKeyed): IAutoMovieStagingGroup {
    return AutoMovieMotionPosture.base({
      ...start,
      initial: standing,
      poses: [
        ...steps.flatMap(({ swing, off, mid, land }, index) => [
          { name: `off${index + 1}`, place: off, ...swing.off },
          { name: `mid${index + 1}`, place: mid, ...swing.mid },
          { name: `land${index + 1}`, place: land, ...swing.land },
        ]),
        { name: "settled", values: standing, ...settle },
      ],
    });
  }

  /**
   * Where a person would stand over a foot: the middle below the hips, and degrees of the turn to the left.
   *
   * @template Quantity Plain numbers, or staging numbers that are drawn or read from a table.
   */
  export interface IPlace<Quantity extends IAutoMovieStagingNumber = number> {
    readonly x?: Quantity;
    readonly y?: Quantity;
    readonly z?: Quantity;
    readonly turn?: Quantity;
  }

  /** One footfall. A drawn quantity of it has one value wherever the walk uses that step. */
  export interface IStep<Quantity extends IAutoMovieStagingNumber = number> extends IPlace<Quantity> {
    readonly side: AutoMovieBodySide;

    /** Moment that releases this landing, `off<n>` of this foot's own next step. With `null` the foot stays. */
    readonly until: string | null;

    /** Seconds since the landing before, where they are others than those of the walk. All parts of the step share one draw. */
    readonly seconds?: IAutoMovieStagingNumber;

    /** Seconds for which both feet stand before it, beside their share of the step. */
    readonly waits?: IAutoMovieStagingNumber;

    /** Legs by which this foot is up on its way, where they are others than those of the walk. */
    readonly lifts?: Quantity;

    /** Degrees by which the ground rises there, the way the toes look. Level when absent. */
    readonly slope?: Quantity;

    /** What bears from this landing until the foot leaves again, where it differs from the walk. */
    readonly on?: ISolePart | readonly [ITread, ...ITread[]];

    /** How far the trunk turns on this step, where it differs from the walk. `null`, no turn. */
    readonly trunk?: ITrunk<Quantity> | null;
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
     * parts. When neither states it, a whole sole lies flat, and a part gives as much as its flesh
     * and the joint over it. A foot rolls over its parts, as in {@link ROLLS}.
     */
    readonly hold?: IAutoMovieDirections;
  }

  /** Degrees by which the pelvis and the chest turn about the upright to each side of the way. */
  export interface ITrunk<Angle extends IAutoMovieStagingNumber = number> {
    readonly pelvis: Angle;
    readonly chest: Angle;
  }

  /**
   * Half of the ranges through which the pelvis and the seventh vertebra of the chest turned about
   * the upright in a pass, 5.2 and 14.6 degrees, as the means of 201 people at 5 km/h. Both are at
   * their greatest close to a landing, against each other.
   */
  export const TRUNK: ITrunk = WALK_TRUNK;

  /** How a foot rolls heel-to-toes, and toes-to-heel on a way back. */
  export const ROLLS: readonly [ITread, ...ITread[]] = [
    { part: "Heel", bears: "first" },
    { part: "ToePads", bears: "last" },
  ];
  export const BACK: readonly [ITread, ...ITread[]] = [
    { part: "ToePads", bears: "first" },
    { part: "Heel", bears: "last" },
  ];

  /** What the footfalls are counted in: legs of whoever walks, or metres of the scene where a tread or a thing says where they are. */
  export type IBy = "leg" | "scene";

  /** The moment at which each foot leaves its first stand, or `null` where it stays. */
  export type IOpening = Readonly<Record<AutoMovieBodySide, string | null>>;

  /**
   * A walk. A drawn length or angle of the walk itself has one value for all steps. A step that shall
   * differ states its own.
   */
  export interface IWalk {
    /** Who walks. */
    readonly body: IAutoMovieMotionBody;
    readonly steps: readonly IStep<IAutoMovieStagingNumber>[];

    /** Moment that releases each foot from where it stood, `off<n>` of its first step. With `null` it stays. */
    readonly opening: IOpening;
    readonly by: IBy;

    /**
     * Seconds from one landing to the next. A drawn number is drawn anew for each part of a step, so
     * a gait can be uneven, and one from a table goes with the manner of the performer.
     */
    readonly seconds: IAutoMovieStagingNumber;

    /**
     * Seconds of standing before, until the moment `still` (none when absent, and then no such
     * moment), and seconds in which weight leaves the first foot. With no steps or settling
     * and no initial wait, `still` marks the start of a continuing stand.
     */
    readonly still?: IAutoMovieStagingNumber;
    readonly loads: IAutoMovieStagingNumber;

    /**
     * Seconds after the last landing in which the hips rise over both feet and all parts of the
     * soles come down, until the moment `settled`. The hips are up as the last foot lands when absent.
     */
    readonly settles?: IAutoMovieStagingNumber;

    /**
     * Share of a step for which both feet bear: more in a slow, old or careful walk, less in a
     * brisk one. It lies between 0 and 1. One draw holds for all steps.
     */
    readonly shared: IAutoMovieStagingNumber;

    /**
     * What bears under both feet at the start and at each landing without its own choice.
     * State one part or a sequence such as {@link ROLLS} or {@link BACK}.
     */
    readonly on: ISolePart | readonly [ITread, ...ITread[]];

    /** What each part of a sole holds on the ground that states nothing of its own. */
    readonly hold?: IAutoMovieDirections;

    /** Degrees by which the toes point out at each landing more than they did in the stand, negative inward. 0 when absent. */
    readonly toes?: IAutoMovieStagingNumber;

    /** Legs by which a foot is up as it passes the other one, and by which it passes farther out. 0 aside when absent. */
    readonly lifts: IAutoMovieStagingNumber;
    readonly passes?: IAutoMovieStagingNumber;

    /** Legs by which the hips are higher on the way, negative when lower. The feet alone decide when absent. */
    readonly lowers?: IAutoMovieStagingNumber;

    /** Legs by which hips whose height is stated are higher in the middle of a step than at a landing. 0 when absent. */
    readonly bobs?: IAutoMovieStagingNumber;

    /** How much lower the hips are besides, in what the footfalls are counted in, as over treads that are one below the other. 0 when absent. */
    readonly sinks?: IAutoMovieStagingNumber;

    /** Legs by which the chest is ahead of the hips. */
    readonly leans?: IAutoMovieStagingNumber;

    /** How the hands swing beside the hips. `null`, another act says what they do. */
    readonly arms: ISwing<IAutoMovieStagingNumber> | null;

    /**
     * How far the trunk turns against the legs. At a landing the pelvis is ahead on the side of the
     * foot that lands and the chest on the other one. Not turned when absent or `null`; pass
     * {@link TRUNK} for the measured means, or state another turn on a step that differs. The head
     * goes along, unless a look holds it.
     */
    readonly trunk?: ITrunk<IAutoMovieStagingNumber> | null;

    /** Bodies that the person carries. */
    readonly carries?: readonly string[];
  }

  /** Where the hands are at each landing, in lengths of the arm from the hips. */
  export interface ISwing<Quantity extends IAutoMovieStagingNumber = number> {
    /** By which the hand of the other side is ahead of the middle of its swing as a foot lands. */
    readonly swings: Quantity;

    /** To the side of the hips. */
    readonly out: Quantity;

    /** By which the middle of the swing is ahead of the hips. 0 when absent. */
    readonly ahead?: Quantity;

    /** Share of `swings` by which the hand on the side of the foot is behind that middle. 1 when absent. */
    readonly back?: Quantity;
  }

  /** The moment that places are counted from. */
  export interface IStood {
    /** When the body stands where all places are counted from. */
    readonly stood: IAutoMovieInstantReference;
  }

  /**
   * Walk. The feet stay where they came to until the staging ends.
   *
   * @returns The act with the moments of the steps, `begin` and `end`.
   */
  export function walk(
    { id, location, from, until, stood, ...way }: IWalk & IAutoMovieMotionStart & Partial<IStood>,
  ): IAutoMovieStagingGroup {
    const { beats: [first, ...others], contacts } = walkHelpers.parts(
      { ...way, stood: standingAt(from, stood) },
    );
    return AutoMovieMotionPassage.course({
      id,
      location,
      from,
      ...(until === undefined ? {} : { until }),
      beats: [first!, ...others],
      contacts: contacts(null),
    });
  }

  /** Steps that are all alike, straight ahead or back. */
  export interface IEven
    extends
      Pick<IWalk, "body" | "by" | "hold" | "on"> {
    /**
     * Seconds from one landing to the next. One draw supplies the period, contact offsets and hip arrival.
     */
    readonly seconds: IAutoMovieStagingNumber;

    /**
     * Seconds in which weight leaves the first foot. One draw supplies the cycle start and initial releases.
     */
    readonly loads: IAutoMovieStagingNumber;

    /**
     * Share of a step for which both feet bear.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    readonly shared: IAutoMovieStagingNumber;

    /** How far ahead of the other foot each one lands, negative for a way back. */
    readonly step: IAutoMovieStagingNumber;

    /**
     * Number of passes, in each of which both feet take a step.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly passes: number;

    /** The foot that goes first. */
    readonly first: AutoMovieBodySide;

    /** Legs by which the hips are higher on the way, negative when lower. */
    readonly lowers: IAutoMovieStagingNumber;

    /** Metres by which a foot goes straight up before it swings and comes straight down. */
    readonly lifts: IAutoMovieStagingNumber;

    /** Degrees of each knee over a pass from which its leg is solved. The feet alone decide when absent or `null`. */
    readonly limb?: IKnee | null;
  }

  /** Degrees by which a knee is bent over a pass of even steps. */
  export interface IKnee {
    /** Half way through the swing. */
    readonly swing: IAutoMovieStagingNumber;

    /** At the landing and until the foot leaves. */
    readonly stance: IAutoMovieStagingNumber;

    /** Seconds over which it takes over from the pose before. */
    readonly ramp: IAutoMovieStagingNumber;
  }

  /** Even steps for an act that takes the steps of whoever carries, pushes or leads something. */
  export interface IEvenSteps extends IEven, IStood {
    /** Id of the moment at which the steps begin, as it is named beside the act that takes them, such as `walks/begin`. */
    readonly begins: string;

    /** Id of the moment at which they end, such as `walks/end`. */
    readonly stops: string;
  }

  /**
   * Walk with steps that are all alike, however many they are. Both feet stay where they came to until
   * the staging ends, one step apart.
   *
   * @returns The act with the moments `begin` and `end`, at which the last foot has landed.
   */
  export function evenly(
    { id, location, from, until, stood, ...gait }: IEven & IAutoMovieMotionStart & Partial<IStood>,
  ): IAutoMovieStagingGroup {
    return AutoMovieMotionPassage.steps({
      ...evenSteps({ ...gait, stood: standingAt(from, stood), begins: `${id}/begin`, stops: `${id}/end` }),
      id,
      location,
      from,
      ...(until === undefined ? {} : { until }),
    });
  }

  /**
   * The same steps for `AutoMovieMotionPassage.steps`, or for an act that takes such steps beside what the
   * hands do.
   */
  export function evenSteps(
    props: IEvenSteps,
  ): Omit<AutoMovieMotionPassage.ISteps, keyof IAutoMovieMotionStart> {
    return walkHelpers.cycle(props);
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

    /** Moment that releases each foot from where it stood, `off<n>` of its first step. With `null` it stays. */
    readonly opening: IOpening;

    /** Seconds from one landing to the next, where no step waits. A drawn number is drawn anew for each part of a step. */
    readonly seconds: IAutoMovieStagingNumber;

    /** Share of such a step for which both feet bear, between 0 and 1. One draw holds for all steps. */
    readonly shared: IAutoMovieStagingNumber;

    /** Seconds in which weight shifts off the first foot when the first mark states no `waits`. */
    readonly loads: IAutoMovieStagingNumber;

    /** What bears each foot without its own rest at the begin. The ground on which it stood when absent. */
    readonly ground?: IAutoMovieFrameReference;

    /** Where each sole is at the begin, on something that moves. Where it stood when absent. */
    readonly rests?: Readonly<Partial<Record<AutoMovieBodySide, IAutoMovieFrameReference>>>;
  }

  /** One step onto a place. */
  export interface IMark {
    readonly side: AutoMovieBodySide;

    /** Moment that releases this landing, `off<n>` of this foot's own next step. With `null` the foot stays. */
    readonly until: string | null;

    /** Where the middle of the sole comes to, with `+Y` up and `+Z` the way the toes look. */
    readonly to: IAutoMovieFrameReference;

    /** Seconds for which both feet stand before it. */
    readonly waits?: IAutoMovieStagingNumber;

    /** How far the foot is above the middle of both places as it passes. */
    readonly lift: sized.ILength;

    /** Share of the way from the other foot to this one at which the hips are when it lands, between 0 and 1. */
    readonly leans: IAutoMovieStagingNumber;
  }

  /**
   * Shift over the supporting foot without tipping sideways at first release, then put one foot
   * after the other on stated places. A foot stays where it landed until the moment its mark states.
   *
   * @returns The act with the moments `begin`, `off1`, `mid1` and `land1` and so on for each step, and `end`.
   */
  export function onMarks(
    { id, location, from, until, body, stood: origin, marks, opening, seconds, shared: overlaps, loads, ground: carrier, rests }: IMarks,
  ): IAutoMovieStagingGroup {
    // Both halves of a swing and the time on both feet divide one step.
    const shared = sharedNumber("@Passage/doubleSupport", overlaps);
    const stood = standingAt(from, origin);
    const spreads = spreadsOf(body);
    const soleOf = (side: AutoMovieBodySide): IAutoMovieFrameReference => onPart(
      body,
      `${side}Sole`,
    );
    // A mark can contain a draw. The swing, landing, contact and next step share its frame.
    const strides = marks.map(({ side, until: leaves, to, waits, lift, leans }, index) =>
      walkHelpers.stride({
        side, until: leaves, to: sharedFrame(`@Passage/mark${index}`, to), waits, lift,
        leans: sharedNumber(`@Passage/landingShare${index}`, leans),
      }, index));
    const { left, right } = rests ?? {};
    const initial = {
      left: left === undefined ? undefined : sharedFrame("@Passage/leftRest", left),
      right: right === undefined ? undefined : sharedFrame("@Passage/rightRest", right),
    };
    const ground = carrier === undefined ? undefined : sharedFrame("@Passage/ground", carrier);
    const supportOf = (side: AutoMovieBodySide) => initial[side] ?? ground;
    const feet = footfallsOf(strides, opening);
    const bearing = otherOf(strides[0]!.side);
    /** Where a foot stands before a step. */
    const before = (
      side: AutoMovieBodySide,
      index: number,
    ): IAutoMovieFrameReference => {
      const mark = feet.after[index]![side].step?.to;
      if (mark !== undefined) return mark;
      // The starting contact keeps the sole's offset in its support frame.
      // Carry that same offset through the swing and hip references.
      const support = supportOf(side);
      const frame = facing(held(soleOf(side), stood));
      return support === undefined ? frame : { type: "carried", frame, from: held(support, stood), to: support };
    };
    const mixed = (
      a: IAutoMovieFrameReference,
      b: IAutoMovieFrameReference,
      fromWeight: IAutoMovieStagingNumber,
      toWeight: IAutoMovieStagingNumber,
    ): IAutoMovieFrameReference => ({
      type: "between",
      members: [
        { frame: a, weight: fromWeight },
        { frame: b, weight: toWeight },
      ],
    });
    const swing: IAutoMovieNumberSum<IAutoMovieStagingNumber> = {
      ...sum(1, { value: shared, factor: -1 }),
      factor: [seconds, 0.5],
    };
    const overlap: IAutoMovieNumberSum<IAutoMovieStagingNumber> = sum({
      value: seconds,
      factor: shared,
    });
    const beats: [IBeat, ...IBeat[]] = [
      beat(strides[0]!.departure, strides[0]!.step.waits ?? loads, {
        sets: "begin",
        root: { frame: onPart(body), in: before(bearing, 0), tips: 0, spread: spreads.over },
        named: [standsOn({ body, stood }).hipsOver({ [`${bearing}Sole`]: 1 })],
      }),
    ];
    strides.forEach(({ side, departure, landing, step: { to, waits, lift, leans } }, index) => {
      if (index !== 0) beats.push(beat(departure, waits ?? overlap));
      beats.push(
        beat(`mid${index + 1}`, swing, { sets: departure, named: [{ frame: soleOf(side), in: mixed(before(side, index), to, 0.5, 0.5), place: { x: 0, y: lift, z: 0 }, spread: spreads.sole }] }),
        beat(landing, swing, {
          root: {
            frame: onPart(body),
            in: mixed(before(otherOf(side), index), to, sum(1, { value: leans, factor: -1 }), leans),
            place: { x: 0, z: 0 }, facing: 0, leans: 0, tips: 0, spread: spreads.over,
          },
        }),
      );
    });
    return AutoMovieMotionPassage.course({
      id, location, from, ...(until === undefined ? {} : { until }),
      beats,
      contacts: feet.stands.map(({ side, step, from, to }): IContact => {
        const span = { from, to, sets: null };
        if (step !== null) return { a: step.to, b: soleOf(side), hold: foothold.HOLDS.Sole, ...span };
        const support = supportOf(side);
        return support === undefined ? foothold({ body, stood, part: `${side}Sole`, span }) : { a: support, b: soleOf(side), hold: keptFrom(stood), ...span };
      }),
    });
  }
}
