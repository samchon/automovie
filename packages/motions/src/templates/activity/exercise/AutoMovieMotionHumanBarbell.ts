import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { FLOOR_LIFTS } from "../../../internal/exercise/FLOOR_LIFTS";
import type { IExerciseLoad } from "../../../internal/exercise/IExerciseLoad";
import type { IExerciseMove } from "../../../internal/exercise/IExerciseMove";
import { WORKOUT_MOVES } from "../../../internal/exercise/WORKOUT_MOVES";
import { BAR_AT_THIGHS } from "../../../internal/exercise/places/BAR_AT_THIGHS";
import { BAR_ON_SHOULDERS } from "../../../internal/exercise/places/BAR_ON_SHOULDERS";
import { BAR_OVERHEAD } from "../../../internal/exercise/places/BAR_OVERHEAD";
import { repeatedExercise } from "../../../internal/exercise/repeatedExercise";
import { bothArms } from "../../../internal/exercise/shapes/bothArms";
import { bothKnees } from "../../../internal/exercise/shapes/bothKnees";
import { hanging } from "../../../internal/exercise/shapes/hanging";
import { rangeShare } from "../../../internal/exercise/shapes/rangeShare";
import { turned } from "../../../internal/exercise/shapes/turned";
import { stagedExercise } from "../../../internal/exercise/stagedExercise";
import { entered } from "../../../internal/exercise/stations/entered";
import { under } from "../../../internal/exercise/stations/under";
import { weightPlace } from "../../../internal/exercise/weightPlace";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type Contact = stagedExercise.Contact;
type Shape = IAutoMovieMotionHumanPose.IBodyShape;

/**
 * Standing lifts of a barbell that the plain rows of `AutoMovieMotionHumanWorkout` do not
 * express: the legs help the arms, the feet move or two lifts follow one another.
 *
 * | Exercise | A repetition | Instants beside the ways' own |
 * | --- | --- | --- |
 * | `pushPress` | dip, drive, press, lower to the shoulders | none |
 * | `thruster` | squat, stand and press in one drive | `lowered<n>`, `driven<n>` |
 * | `uprightRow` | pull along the body, lower | none |
 * | `sumoDeadlift` | down to the floor between the legs, up | none |
 * | `jerk` | dip, drive, land split under the bar, step in | `dipped`, `driven`, `landed`, `stepsBack`, `stepsIn` |
 * | `cleanAndJerk` | from the floor to the shoulders, then the jerk | those of the clean and of the jerk |
 *
 * The performer already holds the weight as a set is entered. Without a `load` the same
 * movement is done with empty hands. A pair of dumbbells rides the hands.
 */
export namespace AutoMovieMotionHumanBarbell {
  /** A set. */
  export interface ISet extends repeatedExercise.IRepetition {
    /** The weight the performer already holds; empty hands when absent. */
    load?: IExerciseLoad;
  }

  /** A set in which the legs start the weight. */
  export interface IDipped extends ISet {
    /**
     * Degrees the knees bend in the dip; 74 when absent, which lowers a body whose legs are
     * half its height by about a tenth of that height.
     *
     * @exclusiveMinimum 0
     * @maximum 100
     */
    dip?: number;
  }

  /** A set of thrusters. */
  export interface IThruster extends ISet {
    /**
     * Degrees the knees bend at the bottom; 125 when absent, with the hips below the knees.
     *
     * @exclusiveMinimum 0
     * @maximum 150
     */
    depth?: number;
  }

  /** A set of upright rows. */
  export interface IUprightRow extends ISet {
    /**
     * Where the bar turns: at the upper `chest`, with the elbows level with the shoulders, or
     * under the `chin`, with the elbows above them. `chest` when absent.
     */
    to?: "chest" | "chin";
  }

  /** A set of deadlifts with a wide stance. */
  export interface ISumoDeadlift extends ISet {
    /**
     * Distance between the feet in widths of the shoulders; 1.75 when absent. The feet step
     * there over `enter` and back over `release`. A set without `enter` stands as it was
     * entered.
     *
     * @minimum 1
     */
    stance?: number;

    /**
     * Degrees each foot turns out as it steps there; 42 when absent.
     *
     * @minimum 0
     * @maximum 90
     */
    turnout?: number;
  }

  /** A set of split jerks. */
  export interface IJerk extends IDipped {
    /** The foot that lands ahead. */
    side: AutoMovieHumanSide;

    /**
     * How far each foot lands from where it stood, the front one ahead and the rear one
     * behind, in leg lengths of a thigh and a shank. 0.4 when absent.
     *
     * @exclusiveMinimum 0
     */
    split?: number;
  }

  /** A set of the two lifts in one. `tempo.concentricDuration` is the clean's. */
  export interface ICleanAndJerk extends IJerk {
    /**
     * Seconds the body stands with the bar on the shoulders between the two lifts.
     *
     * @exclusiveMinimum 0
     */
    rack: number;

    /**
     * Seconds from the dip of the jerk to the stand under the bar overhead.
     *
     * @exclusiveMinimum 0
     */
    jerk: number;
  }

  /**
   * Dip with an upright trunk, drive the weight off the shoulders with the legs and press it
   * overhead.
   *
   * @param props The set and the depth of the dip.
   * @returns The set, decided at the last `top<n>`. It ends standing.
   * @see https://www.catalystathletics.com/exercise/87/Push-Press/
   * @see https://www.crossfit.com/essentials/the-push-press
   */
  export function pushPress(props: IDipped): IAutoMovieMotionHumanPlay {
    const { dip = DIP, ...set } = props;
    return repeatedExercise({
      ...set, name: "pushPress", side: "right",
      move: {
        lowers: "back",
        rest: RACKED, effort: OVERHEAD,
        out: [
          { at: 0.35, shape: racked(dip), weight: BAR_ON_SHOULDERS },
          // The knees are straight before the arms take over.
          { at: 0.6, shape: RACKED, weight: BAR_ON_SHOULDERS },
        ],
        weight: { rest: BAR_ON_SHOULDERS, effort: BAR_OVERHEAD },
      },
    });
  }

  /**
   * Squat with the weight on the shoulders and drive it overhead without a stop.
   *
   * The first repetition starts from the shoulders and every other one from overhead: the
   * weight comes down to the shoulders on the way into the squat.
   *
   * @param props The set and the depth of the squat.
   * @returns The set, decided at the last `bottom<n>`. It ends standing.
   * @see https://www.crossfit.com/essentials/the-thruster
   */
  export function thruster(props: IThruster): IAutoMovieMotionHumanPlay {
    const { depth = 125, load } = props;
    const { pitch } = WORKOUT_MOVES.frontSquat.effort;
    return stagedExercise({
      name: "thruster",
      set: props,
      load,
      lowers: "out",
      ends: "standing",
      starts: { posture: RACKED },
      rest: { posture: OVERHEAD },
      out: [
        {
          name: "lowered",
          share: 0.4,
          weight: BAR_ON_SHOULDERS,
          at: (n) => n === 1 ? undefined : { posture: RACKED, stop: false },
        },
      ],
      effort: {
        posture: { pitch, joints: { ...RACKED.joints, ...bothKnees(depth) } },
      },
      back: [
        {
          name: "driven",
          share: 0.6,
          at: { posture: RACKED, stop: false },
          weight: BAR_ON_SHOULDERS,
        },
      ],
      weight: {
        starts: BAR_ON_SHOULDERS,
        rest: BAR_OVERHEAD,
        effort: BAR_ON_SHOULDERS,
      },
      contacts: () => SOLES,
    });
  }

  /**
   * Pull the weight straight up along the body with the elbows leading.
   *
   * @param props The set and how high the weight comes.
   * @returns The set, decided at the last `top<n>`. It ends standing.
   * @see https://us.humankinetics.com/blogs/excerpt/upright-row
   */
  export function uprightRow(props: IUprightRow): IAutoMovieMotionHumanPlay {
    const { to = "chest", ...set } = props;
    const { abduction, weight } = PULLED_UP[to];
    return repeatedExercise({
      ...set, name: "uprightRow", side: "right",
      move: {
        lowers: "back",
        rest: HELD_LOW,
        effort: {
          pitch: 0,
          joints: {
            ...bothKnees(0),
            // Turned in, so that the forearms hang from the raised elbows.
            ...bothArms({ flexion: 0, abduction, twist: rangeShare(-1) }, 140),
          },
        },
        weight: { rest: BAR_AT_THIGHS, effort: weight },
      },
    });
  }

  /**
   * Lower the weight to the floor between wide feet and stand up with it.
   *
   * The arms hang inside the knees, and the trunk stays more upright than over a narrow
   * stance.
   *
   * @param props The set and the stance.
   * @returns The set, decided at the last `bottom<n>`. It ends standing.
   * @see https://pubmed.ncbi.nlm.nih.gov/10912892/
   * @see https://www.mdpi.com/2075-4663/6/3/90
   */
  export function sumoDeadlift(
    props: ISumoDeadlift,
  ): IAutoMovieMotionHumanPlay {
    const { enter, release, stance = 1.75, turnout = 42, load } = props;
    const wide = (
      side: AutoMovieHumanSide,
    ): Pick<Contact, "effector" | "target" | "heading" | "lift"> => ({
      effector: { type: "foot", side },
      target: under(side, stance),
      heading: side === "left" ? turnout : -turnout,
      lift: STEP_LIFT,
    });
    return stagedExercise({
      name: "sumoDeadlift", set: props, load, lowers: "out", ends: "standing",
      rest: { posture: HELD_LOW },
      effort: { posture: { pitch: SUMO_PITCH, joints: { ...bothKnees(65), ...hanging(SUMO_PITCH, 0), ...turned(-0.5, 0) } } },
      weight: { rest: BAR_AT_THIGHS, effort: "floor" },
      // One foot steps while the other bears.
      contacts: ({ first }) => enter === undefined ? SOLES : [
        { effector: { type: "foot", side: "right" }, end: "entering" },
        { ...wide("left"), start: "entering", ...(release === undefined ? {} : { end: "release" }) },
        { ...wide("right"), start: first, ...(release === undefined ? {} : { end: "leaving" }) },
        ...(release === undefined ? [] : [
          stepTo("left", entered("left"), "leaving"), stepTo("right", entered("right"), "end"),
        ]),
      ],
    });
  }

  /**
   * Dip and drive the weight off the shoulders, drop under it with the feet split and bring
   * the feet together again, the front one first.
   *
   * @param props The set, the front foot, the dip and the split.
   * @returns The set, decided at the last `top<n>`. It ends standing.
   * @see https://www.catalystathletics.com/exercise/60/Split-Jerk/
   */
  export function jerk(props: IJerk): IAutoMovieMotionHumanPlay {
    const { count, side, dip = DIP, split = SPLIT, load } = props;
    return stagedExercise({
      name: "jerk", set: props, load, lowers: "back", ends: "standing",
      rest: { posture: RACKED }, effort: { posture: OVERHEAD },
      out: jerked(side, dip),
      weight: { rest: BAR_ON_SHOULDERS, effort: BAR_OVERHEAD },
      contacts: () => [
        ...SIDES.map((foot): Contact => ({ effector: { type: "foot", side: foot }, end: "driven1" })),
        ...Array.from({ length: count }, (_, i) =>
          splits(i + 1, side, split, entered, i + 1 < count ? { end: `driven${i + 2}` } : {})).flat(),
      ],
      flights: (n) => ({ start: `driven${n}`, end: `landed${n}` }),
      balance: "free",
    });
  }

  /**
   * Lift the weight from the floor to the shoulders, stand, and jerk it overhead.
   *
   * Then it goes back over the shoulders and the thighs to the floor.
   *
   * @param props The set, the seconds of both lifts and between them, and the split.
   * @returns The set, decided at the last `top<n>`. It ends standing.
   * @see https://www.nsca.com/education/articles/kinetic-select/power-clean/
   * @see https://www.catalystathletics.com/exercise/60/Split-Jerk/
   */
  export function cleanAndJerk(
    props: ICleanAndJerk,
  ): IAutoMovieMotionHumanPlay {
    const { count, side, dip = DIP, split = SPLIT, rack, jerk: seconds, load } = props;
    const clean = FLOOR_LIFTS.powerClean;
    const passing = (posture: Shape): stagedExercise.IPosition => ({
      posture,
      stop: false,
    });
    const parts = jerked(side, dip);
    /** The feet jump a little wider under the clean and stay there for the jerk. */
    const landed = (foot: AutoMovieHumanSide): IAutoMovieMotionFrameTarget => under(
      foot,
      1.1,
    );
    const pushed = (n: number): readonly Contact[] => SIDES.map((foot) => ({
      effector: { type: "foot", side: foot, point: "ball" },
      kind: "pivot",
      start: `power${n}`,
      end: `extended${n}`,
    }));
    return stagedExercise({
      name: "cleanAndJerk", set: props, load, lowers: "back", ends: "standing",
      rest: { posture: clean.start }, effort: { posture: OVERHEAD },
      out: [
        { name: "pulled", share: 0.3, at: passing(clean.pulled), weight: clean.weight.pulled },
        { name: "power", share: 0.41, at: passing(clean.power), weight: clean.weight.power },
        { name: "extended", share: 0.52, at: passing(clean.extended), weight: clean.weight.power },
        { name: "received", share: 0.58, at: passing(clean.received), weight: clean.weight.caught },
        { name: "caught", share: 0.7, at: { posture: clean.caught, stop: true }, weight: clean.weight.caught },
        { name: "racked", length: rack, at: { posture: RACKED, stop: true }, weight: BAR_ON_SHOULDERS },
        { name: "jerked", length: part(seconds, parts[0]!.share), at: { posture: RACKED, stop: true }, weight: BAR_ON_SHOULDERS },
        ...parts.map(({ share, ...row }, i) => ({
          ...row, length: part(seconds, (parts[i + 1]?.share ?? 1) - share),
        })),
      ],
      back: [
        { name: "returned", share: 0.25, at: passing(racked(20)), weight: BAR_ON_SHOULDERS },
        { name: "lowered", share: 0.6, at: passing(clean.lowered), weight: clean.weight.power },
      ],
      weight: { rest: "floor", effort: BAR_OVERHEAD },
      contacts: () => [
        ...SIDES.map((foot): Contact => ({ effector: { type: "foot", side: foot }, end: "power1" })),
        ...Array.from({ length: count }, (_, i) => {
          const n: number = i + 1;
          return [
            ...pushed(n),
            ...SIDES.map((foot): Contact => ({
              effector: { type: "foot", side: foot }, target: landed(foot), start: `received${n}`, end: `driven${n}`,
            })),
            ...splits(n, side, split, landed, n < count ? { end: `power${n + 1}` } : {}),
          ];
        }).flat(),
      ],
      flights: (n) => [
        { start: `extended${n}`, end: `received${n}` }, { start: `driven${n}`, end: `landed${n}` },
      ],
      balance: "free",
    });
  }

  /** The instants of a jerk, by shares of its seconds, stated for the right foot ahead. */
  function jerked(
    side: AutoMovieHumanSide,
    dip: number,
  ): readonly (IPart & { share: number })[] {
    const mirror = side === "left" ? { mirrored: true as const } : {};
    const position = (
      posture: Shape,
      stop: boolean,
    ): stagedExercise.IPosition => ({
      posture,
      ...mirror,
      stop,
    });
    const split: Shape = {
      pitch: 0,
      joints: {
        ...OVERHEAD.joints,
        rightLowerLeg: { flexion: 75 },
        leftLowerLeg: { flexion: 35 },
      },
    };
    return [
      { name: "dipped", share: 0.14, at: position(racked(dip), false), weight: BAR_ON_SHOULDERS },
      { name: "driven", share: 0.24, at: position(RACKED, false), weight: BAR_ON_SHOULDERS },
      { name: "landed", share: 0.31, at: position(split, false), weight: BAR_OVERHEAD },
      // The split stands still under the bar before the feet come together.
      { name: "stepsBack", share: 0.5, at: position(split, true), weight: BAR_OVERHEAD },
      { name: "stepsIn", share: 0.76, at: position(OVERHEAD, false), weight: BAR_OVERHEAD },
    ];
  }

  /** One instant passed, without the seconds that follow it. */
  interface IPart {
    readonly name: string;
    readonly at: stagedExercise.IPosition;
    readonly weight: IExerciseMove.Place;
  }

  /**
   * The feet from the landing of jerk `n` until they leave the floor again: apart, then the
   * front one back at its station and the rear one beside it.
   */
  function splits(
    n: number, lead: AutoMovieHumanSide, legs: number,
    station: (side: AutoMovieHumanSide) => IAutoMovieMotionFrameTarget, until: { end?: string },
  ): readonly Contact[] {
    const rear = AutoMovieMotionHumanSide.other(lead);
    const apart = (
      side: AutoMovieHumanSide,
      share: number,
    ): IAutoMovieMotionFrameTarget => ({
      type: "proportional",
      of: station(side),
      axes: "heading",
      z: { shares: { thigh: share, shank: share } },
    });
    return [
      {
        effector: { type: "foot", side: lead },
        target: apart(lead, legs),
        start: `landed${n}`,
        end: `stepsBack${n}`,
      },
      {
        effector: { type: "foot", side: rear, point: "ball" },
        kind: "pivot",
        target: apart(rear, -legs),
        start: `landed${n}`,
        end: `stepsIn${n}`,
      },
      { ...stepTo(lead, station(lead), `stepsIn${n}`), ...until },
      { ...stepTo(rear, station(rear), `top${n}`), ...until },
    ];
  }

  function stepTo(
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionFrameTarget,
    start: string,
  ): Contact {
    return { effector: { type: "foot", side }, target, lift: STEP_LIFT, start };
  }

  function part(of: number, share: number): IAutoMovieMotionHumanPhases.Length {
    return { type: "part", of, share };
  }

  /** The weight on the front of the shoulders over bent knees and an upright trunk. */
  function racked(knees: number): Shape {
    return { pitch: 0, joints: { ...RACKED.joints, ...bothKnees(knees) } };
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Both soles stay where they were entered. */
const SOLES: readonly Contact[] = SIDES.map((side) => ({
  effector: { type: "foot", side },
}));

/** Standing with the weight on the front of the shoulders, as a press starts. */
const RACKED = WORKOUT_MOVES.overheadPress.rest;

/** Standing under the weight on straight arms, as a press ends. */
const OVERHEAD = WORKOUT_MOVES.overheadPress.effort;

/** Standing with the weight at long arms. */
const HELD_LOW = WORKOUT_MOVES.deadlift.rest;

/** Knees that lower the hips by a tenth of a body whose thigh and shank are a quarter of it each. */
const DIP = 74;

/** Leg lengths each foot goes in a split. */
const SPLIT = 0.4;

/** Metres a foot clears the floor in a step. */
const STEP_LIFT = 0.04;

/**
 * The trunk of a wide stance: the 78 degrees of the narrow one (Edington et al. 2018) less
 * the 5 to 10 degrees by which Escamilla et al. (2000) measure it more upright.
 */
const SUMO_PITCH = 70;

/** The top of an upright row: how high the elbows are and where the bar turns. */
const PULLED_UP = {
  chest: {
    abduction: 90,
    // From level upper arms the hands hang over a half forearm below the shoulders.
    weight: weightPlace({
      up: { from: { type: "place", name: "shoulder", side: "left" }, shares: { forearm: -0.7 } },
      ahead: { from: { type: "site", site: "sternum" }, shares: { handBreadth: 0.3 } },
      palms: { x: 0, y: 0, z: -1 },
    }),
  },
  chin: {
    abduction: 110,
    weight: weightPlace({
      up: { from: { type: "site", site: "chin" }, shares: { handBreadth: -0.4 } },
      ahead: { from: { type: "site", site: "chin" }, shares: { handBreadth: 0.3 } },
      palms: { x: 0, y: 0, z: -1 },
    }),
  },
} as const;
