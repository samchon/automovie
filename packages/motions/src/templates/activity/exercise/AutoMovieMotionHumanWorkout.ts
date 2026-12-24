import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanConditioning,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanDriveKeys,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGymMachine,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionManner,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { EXERCISE_MOVES } from "../../../internal/exercise/EXERCISE_MOVES";
import { FLOOR_LIFTS } from "../../../internal/exercise/FLOOR_LIFTS";
import type { IExerciseLoad } from "../../../internal/exercise/IExerciseLoad";
import type { IExerciseMove } from "../../../internal/exercise/IExerciseMove";
import { JUMPING_JACK } from "../../../internal/exercise/JUMPING_JACK";
import { SQUATS } from "../../../internal/exercise/SQUATS";
import { WALL_SEATED } from "../../../internal/exercise/WALL_SEATED";
import { WORKOUT_MOVES } from "../../../internal/exercise/WORKOUT_MOVES";
import { circledArms } from "../../../internal/exercise/circledArms";
import { floorLift } from "../../../internal/exercise/floorLift";
import { repeatedExercise } from "../../../internal/exercise/repeatedExercise";
import { bothArms } from "../../../internal/exercise/shapes/bothArms";
import { bothKnees } from "../../../internal/exercise/shapes/bothKnees";
import { hanging } from "../../../internal/exercise/shapes/hanging";
import { turned } from "../../../internal/exercise/shapes/turned";
import { stagedExercise } from "../../../internal/exercise/stagedExercise";
import { ahead } from "../../../internal/exercise/stations/ahead";
import { entered } from "../../../internal/exercise/stations/entered";
import { AutoMovieMotionHumanClearance } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanEveryday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanApparatus } from "./AutoMovieMotionHumanApparatus";

/** Standing workouts, staged floor holds and fixed apparatus hangs. */
export namespace AutoMovieMotionHumanWorkout {
  /** A rope turn entered from a planted dip and ending in the same dip. */
  export interface IRope extends Omit<
    IAutoMovieMotionHumanConditioning.IRope,
    "cord"
  > {
    /** Measured or staged joint angles at maximum compression, with no airborne lift. */
    crouch: IAutoMovieMotionHumanExerciseKey.IKey;
  }

  /** Both soles clear the whole driven loop from first takeoff through last landing. */
  export function jumpRope(props: IRope): IAutoMovieMotionHumanPlay {
    const { count, period, flight, enter, prop, rotation } = props;
    // The feet bear for the rest of a turn, half of it before the flight and half after.
    const stance: IAutoMovieMotionHumanPhases.Length = {
      type: "part",
      share: 0.5,
      of: { type: "split", of: period, lead: flight, exact: true, take: "rest" },
    };
    const air: IAutoMovieMotionHumanPhases.Length = {
      type: "part",
      of: flight,
      share: 0.5,
    };
    const feet = [
      { effector: { type: "foot", side: "left" } },
      { effector: { type: "foot", side: "right" } },
    ] as const;
    return {
      name: "jumpRope",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "hops", operation: "support" },
        parts: [
          { type: "inputs", name: "hands", as: "grips", over: ["base"] },
          { type: "input", name: "turn", operation: "drive", as: "loop", over: ["grips"] },
          { type: "input", name: "passage", operation: "keepClear", over: ["base", "loop"] },
        ],
        policy: { decisive: `ropeUnder${count}` },
      },
      binding: {
        cycle: { first: "turn", last: "landed", count, boundary: "next" },
        timing: { phases: [
          { name: "acquire", length: enter, fixed: true },
          { name: "turn", length: stance, fixed: true },
          { name: "takeoff", length: air, fixed: true },
          { name: "ropeUnder", length: air, fixed: true },
          { name: "landed", length: stance, fixed: true },
        ] },
        groups: {
          hands: (["left", "right"] as const).map((side) =>
            AutoMovieMotionHumanGrip.on<string>({
              side, time: "turn1", take: false,
              target: { type: "site", entity: prop, site: side === "left" ? props.leftGrip : props.rightGrip },
            }),
          ),
        },
        operands: {
          hops: AutoMovieMotionHumanBase.supportOnClock({
            stances: [
              { time: "start", contacts: feet },
              { time: "takeoff", contacts: [] },
              { time: "landed", contacts: feet },
            ],
            flights: [{ start: "takeoff", end: "landed" }],
            // Each following turn absorbs the preceding landing. Only the final dip is outside the cycle.
            keys: [
              { time: "turn", posture: props.crouch, stop: true },
              { time: "takeoff", posture: "entered", stop: false },
              { time: "landed", posture: "entered", stop: false },
              { time: "end", posture: props.crouch, stop: true },
            ],
            balance: "free", ends: "standing",
          }),
          turn: AutoMovieMotionHumanMechanism.drive({
            prop, articulation: rotation, advance: 360,
            keys: [
              { time: "turn", travel: 0, firstStop: true },
              { time: "ropeUnder", travel: 180 },
              { time: "end", travel: 360, stop: true },
            ],
          }),
          passage: AutoMovieMotionHumanClearance.keep({
            regions: ["soleLeft", "soleRight"],
            obstacle: { type: "entity", entity: prop },
            start: "takeoff1", end: `landed${count}`,
          }),
        },
      },
    };
  }

  /**
   * Turn an exercise bike's crank while the seated rider holds both grips and pedals.
   *
   * @param props The seated rider, the machine's sites and the seconds of a
   *   revolution.
   * @returns The ride, decided at `pedalled`.
   * @see https://doi.org/10.1371/journal.pone.0264346
   */
  export function cycling(
    props: IAutoMovieMotionHumanGymMachine.ICycling,
  ): IAutoMovieMotionHumanPlay {
    return machineRide("cycling", props, {
      first: "drive",
      last: "drive",
      phases: [
        { name: "drive", length: props.period },
        { name: "pedalled", length: 0 },
      ],
      joints: [
        {
          articulation: props.crank,
          advance: 360,
          keys: [
            { time: "drive", travel: 0, firstStop: true },
            { time: "pedalled", travel: 360, stop: true },
          ],
        },
      ],
      decisive: "pedalled",
    });
  }

  /**
   * Pull a rowing ergometer while its seat, handle and feet remain connected.
   *
   * The seat and handle move together through the leg drive. The handle
   * then comes to its finish and moves away before the seat returns.
   *
   * @param props The seated rower, the ergometer's sites and strokes, and the
   *   seconds of each part of a stroke.
   * @returns The rowing, decided at the last `finish<n>`.
   * @see https://www.concept2.com/training/rowing-technique
   */
  export function rowing(
    props: IAutoMovieMotionHumanGymMachine.IRowing,
  ): IAutoMovieMotionHumanPlay {
    const {
      count,
      legs,
      pull,
      handsAway,
      recover,
      seatTravel,
      handleTravel,
      seatStroke,
      handleStroke,
    }: IAutoMovieMotionHumanGymMachine.IRowing = props;
    function slide(
      articulation: string,
      stroke: number,
    ): Omit<IAutoMovieMotionHumanDriveKeys, "prop"> {
      return {
        articulation,
        keys: [
          { time: "catch", travel: 0, stop: true },
          { time: "legsEnd", travel: seatStroke, stop: true },
          { time: "finish", travel: stroke, stop: true },
          { time: "handsAway", travel: seatStroke, stop: true },
          { time: "returned", travel: 0, stop: true },
        ],
      };
    }
    return machineRide("rowing", props, {
      first: "catch", last: "handsAway",
      phases: [
        { name: "catch", length: legs },
        { name: "legsEnd", length: pull },
        { name: "finish", length: handsAway },
        { name: "handsAway", length: recover },
        { name: "returned", length: 0 },
      ],
      joints: [
        slide(seatTravel, seatStroke),
        slide(handleTravel, handleStroke),
      ],
      decisive: `finish${count}`,
    });
  }

  /** Each pair drives the lead knee and then the other knee. */
  export interface ISkip extends Omit<
    IAutoMovieMotionHumanConditioning.ISkip,
    "count"
  > {
    pairs: number;
  }

  /** Both steps share a cycle, with the driven side in each cue name. */
  export function aSkip(props: ISkip): IAutoMovieMotionHumanPlay {
    const { lead, timing, arms, knee, dip } = props;
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [];
    const keys: IAutoMovieMotionHumanBase.ISupportKey<string>[] = [];
    const stances: IAutoMovieMotionHumanPartSupport.IStance<string>[] = [];
    const flights: IAutoMovieMotionHumanBase.ISupportFlight<string>[] = [];
    const first: string = lead === "left" ? "Left" : "Right";
    const second: string = lead === "left" ? "Right" : "Left";
    for (const side of [lead, lead === "left" ? "right" : "left"] as const) {
      const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
      const suffix: string = side === "left" ? "Left" : "Right";
      const drive = `drive${suffix}`;
      const loaded = `loaded${suffix}`;
      const takeoff = `takeoff${suffix}`;
      const landed = `landed${suffix}`;
      const absorbed = `absorbed${suffix}`;
      phases.push(
        { name: drive, length: timing.drive, fixed: true },
        { name: loaded, length: timing.push, fixed: true },
        { name: takeoff, length: timing.flight, fixed: true },
        { name: landed, length: timing.absorb, fixed: true },
        { name: absorbed, length: timing.return, fixed: true },
      );
      const raised: IAutoMovieMotionHumanPose.IBodyShape = {
        joints: {
          [`${side}UpperLeg`]: { flexion: knee[0] },
          [`${side}LowerLeg`]: { flexion: knee[1] },
          [`${side}UpperArm`]: { flexion: -arms[1] },
          [`${other}UpperArm`]: { flexion: arms[0] },
          leftLowerArm: { flexion: arms[2] },
          rightLowerArm: { flexion: arms[2] },
        },
      };
      const bent: IAutoMovieMotionHumanPose.IBodyShape = {
        joints: { ...raised.joints, [`${other}LowerLeg`]: { flexion: dip } },
      };
      keys.push(
        { time: drive, posture: "entered" },
        { time: loaded, posture: bent },
        { time: takeoff, posture: raised },
        { time: landed, posture: raised },
        { time: absorbed, posture: bent },
      );
      const foot = { effector: { type: "foot", side: other } } as const;
      stances.push(
        { time: drive, contacts: [foot] },
        { time: takeoff, contacts: [] },
        { time: landed, contacts: [foot] },
      );
      flights.push({ start: takeoff, end: landed });
    }
    keys.push({ time: "end", posture: "entered" });
    stances.push({
      time: "end",
      contacts: [
        { effector: { type: "foot", side: "left" } },
        { effector: { type: "foot", side: "right" } },
      ],
    });
    return {
      name: "aSkip",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "skip", operation: "support" },
        parts: [],
        policy: { decisive: `landed${second}${props.pairs}` },
      },
      binding: {
        cycle: {
          count: props.pairs,
          first: `drive${first}`,
          last: `absorbed${second}`,
          boundary: "next",
        },
        timing: { phases },
        operands: {
          skip: AutoMovieMotionHumanBase.supportOnClock({
            stances,
            keys,
            flights,
            balance: "free",
            ends: "standing",
          }),
        },
      },
    };
  }

  /**
   * The standing rows, done with empty hands or with a weight in one hand, in each or in both.
   *
   * | Row | Repeated movement |
   * | --- | --- |
   * | `arabesque` | A straight leg rises behind, one arm ahead and one aside |
   * | `armCircles` | Both arms, held out to the sides, draw a circle up in front and down behind |
   * | `backSquat`, `frontSquat`, `gobletSquat` | A squat to level thighs, the hands at a bar on the back or the front of the shoulders or round a weight at the chest |
   * | `deadlift`, `romanianDeadlift`, `goodMorning` | A hinge from the stand: until the weight is on the floor, over nearly straight knees, or with the hands at a bar on the back |
   * | `powerClean`, `snatch` | From the floor in one pull, dropped under and stood up with: on the shoulders, or on straight arms overhead out of a full squat |
   * | `kettlebellSwing` | From a hinge to a tall stand with level arms |
   * | `bentOverRow`, `curl`, `frontRaise`, `lateralRaise`, `shrug` | The named lift of the arms or the shoulders |
   * | `overheadPress`, `tricepsExtension` | From the shoulders, or from behind the head, to straight arms overhead |
   * | `calfRaise` | Up on the balls of both feet |
   * | `legSwings` | A straight leg swings from behind to ahead without landing |
   * | `chestStretch`, `tricepsStretch` | The arms drawn back, or a hand down the back with the other on its elbow |
   * | `chestTrap`, `thighTrap` | The body gives under a ball at the chest or on the thigh |
   * | `lowBlock`, `risingBlock` | From the gathered fists to a forearm low ahead or over the forehead, the other fist at the hip |
   * | `closedHold` | The arms of a couple's hold, one round a back and one offered out |
   * | `streetRock` | The knees give as the ribs turn, and rise as they turn back |
   */
  export type Standing = "armCircles" | keyof typeof WORKOUT_MOVES | FloorLift;

  /**
   * The movement of a row, stated for the right side: its two positions, the way that
   * lowers, what the feet bear on and the places of the hands and of a weight.
   */
  export type IMove = IExerciseMove;

  /** The movements of the named rows. A copy with one part changed is a row of its own. */
  export const MOVES = WORKOUT_MOVES;

  /** Rows that begin with the weight on the floor. */
  export type FloorLift = keyof typeof FLOOR_LIFTS;

  /** Rows whose arms can carry a weight in one hand or one in each. */
  export type SingleHandLoad =
    | "bentOverRow"
    | "calfRaise"
    | "curl"
    | "deadlift"
    | "frontRaise"
    | "kettlebellSwing"
    | "lateralRaise"
    | "overheadPress"
    | "romanianDeadlift"
    | "shrug"
    | "tricepsExtension";

  /** Rows that are done with one weight in both hands, such as a barbell. */
  export type BothHandsLoad =
    | FloorLift
    | "backSquat"
    | "bentOverRow"
    | "curl"
    | "deadlift"
    | "frontRaise"
    | "frontSquat"
    | "gobletSquat"
    | "goodMorning"
    | "kettlebellSwing"
    | "overheadPress"
    | "romanianDeadlift"
    | "shrug"
    | "tricepsExtension";

  /** The count and the seconds of a set, with shapes of the author's own in place of the exercise's. */
  export interface IRepetition extends repeatedExercise.IRepetition {
    /** The position of the effort, authored for the working side; the exercise's own when absent. */
    effort?: IAutoMovieMotionHumanPose.IBodyShape;

    /** The position between repetitions; the exercise's own when absent. */
    rest?: IAutoMovieMotionHumanPose.IBodyShape | "entered";
  }

  export interface IStanding extends IRepetition {
    kind: Standing;

    /**
     * The side that works: the leg that rises or swings, the arm that blocks, stretches or
     * goes round the partner. Exercises with both sides alike do not read it. `right` when
     * absent.
     */
    side?: AutoMovieHumanSide;

    load?: never;
  }

  /** A row done with a weight the performer already holds in one hand, or one in each. */
  export interface ILoaded extends Omit<IStanding, "kind" | "load"> {
    kind: SingleHandLoad;

    /** What the hands hold. */
    load: IExerciseLoad.IOneHand | IExerciseLoad.IEachHand;
  }

  /**
   * A row done with one weight that both hands already hold.
   *
   * A bar lies on the back in `backSquat` and `goodMorning` and on the front of the
   * shoulders in `frontSquat` and at the start of `overheadPress`. A weight stands between
   * the hands before the breastbone in `gobletSquat`, held by grips that run down its
   * sides. `powerClean` and `snatch` begin and end with it on the floor, where `deadlift`
   * has its lowest point. In the other rows it hangs from both arms.
   */
  export interface IBothHands extends Omit<
    IStanding,
    "kind" | "load" | "enter"
  > {
    kind: BothHandsLoad;

    /** The weight and the site each hand holds. */
    load: IExerciseLoad.IBothHands;

    /**
     * Seconds in which the weight comes to its place and the body to the start position.
     *
     * @exclusiveMinimum 0
     */
    enter: number;
  }

  /** A row of the author's own, with empty hands or with a weight the performer already holds. */
  export interface IOwn extends IRepetition {
    /** The movement, stated for the right side. */
    kind: IMove;

    /** The side that works; `right` when absent. */
    side?: AutoMovieHumanSide;

    /** What the hands hold; nothing when absent. */
    load?: IExerciseLoad;
  }

  /** A seated hold against a named upright surface. */
  export interface IWallSit {
    kind: "wallSit";
    on: IAutoMovieMotionTarget;
    /** Posture held against the surface; square knees under an upright back when absent. */
    seated?: IAutoMovieMotionHumanPose.IBodyShape;
    lower: number;
    hold: number;
    rise: number;
    manner?: IAutoMovieMotionManner;
  }

  /** A floor hold entered near its supported pose. */
  export interface IFloorHold {
    /** Plank bears on the toe tips, downward dog on the soles. */
    kind: "plank" | "downwardDog";

    /** The two palm stations. Each frame's +Y points out of the floor. */
    palms: IContacts;

    /** The two toe or sole stations, with the same frame convention. */
    feet: IContacts;

    /**
     * The held shape of the author's own, or the one the body was entered with. The kind's
     * when absent: one straight line from the crown to the heels, or the hips folded over
     * straight legs with the arms in line with the back.
     */
    posture?: IAutoMovieMotionHumanPose.IBodyShape | "entered";

    /** Seconds to settle, greater than zero. */
    approach: number;

    /** Seconds to hold, greater than zero. */
    hold: number;
  }

  /** Left and right material contact stations. */
  export interface IContacts {
    /** The left station. */
    left: IAutoMovieMotionFrameTarget;

    /** The right station. */
    right: IAutoMovieMotionFrameTarget;
  }

  /** A stationary hang from two staged grips. */
  export type IHang = Omit<AutoMovieMotionHumanApparatus.IHold, "apparatus">;

  /** Name the start of a transfer and its landing on the music track. */
  export interface IBeat {
    leave: string;
    time: string;
    side: AutoMovieHumanSide;
  }

  export interface IScore {
    bpm: number;
    lock?: IAutoMovieMotionHumanDance.ILock;
    /** Share of the preceding beat interval used by the transfer. */
    lead: number;
  }

  export interface IStep extends IBeat {
    target: IAutoMovieMotionFrameTarget;
  }

  export interface IDanceSteps extends IScore {
    kind: "stepTouch" | "boxStep";
    beats: readonly [IStep, ...IStep[]];
    lift: number;
  }

  export interface IDancePlanted extends IScore {
    kind: "bounce" | "sway";
    beats: readonly [IBeat, ...IBeat[]];
    /** Vertical dip or lateral weight shift, metres. */
    excursion: number;
  }

  export interface IPivotBeat extends IBeat {
    posture: IAutoMovieMotionHumanPose.IBodyShape | IAutoMovieMotionHumanExerciseKey.IKey | "entered";
  }

  export interface IDancePivot extends IScore {
    kind: "spin" | "underarmTurn";
    beats: readonly [IPivotBeat, ...IPivotBeat[]];
    pivot: AutoMovieHumanSide;
  }

  /** One beat of a figure of the author's own. What it leaves out does not change on it. */
  export interface IFigureBeat extends IBeat {
    /** Where the foot of this beat lands; it stays where it is when absent. */
    target?: IAutoMovieMotionFrameTarget;

    /** Metres the hips dip on the beat, from the height they leave it with. */
    sink?: number;

    /** Metres the hips go toward the foot of this beat. */
    shift?: number;
  }

  /** A figure of steps, dips and shifts of the weight in any order, as in a waltz's rise and fall. */
  export interface IDanceFigure extends IScore {
    kind: "figure";
    beats: readonly [IFigureBeat, ...IFigureBeat[]];

    /** Metres a stepping foot clears the floor. A figure with steps needs it. */
    lift?: number;
  }

  export type IDance = IDanceSteps | IDancePlanted | IDancePivot | IDanceFigure;

  /**
   * Request each authored landing from the tempo or the supplied cue track.
   *
   * The named figures are what their beats say: steps alone, a dip or a shift on every
   * beat, or turns over one foot. `figure` mixes steps, dips and shifts beat by beat.
   *
   * @param props The figure, its beats and its tempo or cue track.
   * @returns The dance, decided at its last beat. It ends standing.
   */
  export function dance(props: IDance): IAutoMovieMotionHumanPlay {
    const { beats, bpm, lock, lead } = props;
    const source: IAutoMovieMotionHumanPhases.IBeatSource = lock === undefined
      ? { type: "tempo", bpm, offset: "interval" }
      : { type: "cues", entity: lock.of, event: lock.event, mode: lock.mode };
    const count: number = beats.length;
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "prepare", length: { type: "beat", source, count, index: 0, lead, closing: bpm } },
      ...beats.flatMap((
        { leave, time },
        index,
      ): IAutoMovieMotionHumanPhases.IPhase[] => [
        { name: leave, length: { type: "beat", source, count, index, closing: bpm } },
        { name: time, length: {
          type: "beat", source, count, index: index + 1, closing: bpm,
          ...(index + 1 < count ? { lead } : {}),
        } },
      ]),
    ];
    if (props.kind === "spin" || props.kind === "underarmTurn") {
      const other: AutoMovieHumanSide = props.pivot === "left"
        ? "right"
        : "left";
      const firstLeave: string = beats[0].leave;
      const lastLand: string = beats[count - 1]!.time;
      return {
        name: "dance",
        law: {
          type: "human", timing: { type: "input" },
          base: { type: "input", name: "figure", operation: "support" },
          parts: [], policy: { decisive: lastLand },
        },
        binding: {
          timing: { phases },
          operands: {
            figure: AutoMovieMotionHumanBase.support<string>({
              contacts: [
                { effector: { type: "foot", side: props.pivot }, start: "start", end: firstLeave },
                { effector: { type: "foot", side: props.pivot, point: "ball" }, kind: "pivot", start: firstLeave, end: lastLand },
                { effector: { type: "foot", side: props.pivot }, start: lastLand, end: "end" },
                { effector: { type: "foot", side: other }, start: "start", end: firstLeave },
                { effector: { type: "foot", side: other }, start: lastLand, end: "end" },
              ],
              keys: [
                { time: "start", posture: "entered", stop: true },
                { time: firstLeave, posture: "entered", stop: true },
                ...props.beats.map(({ time, posture }, index) => ({
                  time, posture, ...(index === count - 1 ? { stop: true } : {}),
                })),
                { time: "end", posture: props.beats[props.beats.length - 1]!.posture, stop: true },
              ],
              ends: "standing",
            }),
          },
        },
      };
    }
    const figure: readonly IFigureBeat[] = props.kind === "bounce"
      ? props.beats.map((beat) => ({ ...beat, sink: props.excursion }))
      : props.kind === "sway"
        ? props.beats.map((beat) => ({ ...beat, shift: props.excursion }))
        : props.beats;
    const lift: number | undefined = "lift" in props ? props.lift : undefined;
    const sink = figure.flatMap(({ leave, time, sink: depth }) =>
      depth === undefined
        ? []
        : [
            { time: leave, depth: 0 },
            { time, depth },
          ],
    );
    const weight = figure.flatMap(({ side, time, shift }) =>
      shift === undefined ? [] : [{ side, time, share: { metres: shift } }],
    );
    return {
      name: "dance",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "figure", operation: "footwork" },
        parts: [], policy: { decisive: beats[count - 1]!.time },
      },
      binding: {
        timing: { phases },
        operands: {
          figure: AutoMovieMotionHumanBase.footwork<string>({
            start: "start", end: "end",
            steps: figure.flatMap(({ leave, time, side, target }) => target === undefined ? [] : [{ leave, time, side, target }]),
            ...(lift === undefined ? {} : { lift }),
            ...(sink.length === 0 ? {} : { sink }),
            // The body comes back between its feet by the end.
            ...(weight.length === 0 ? {} : { weight: [...weight, { time: "end", side: beats[0].side, share: 0 }] }),
          }),
        },
      },
    };
  }

  /** Yoga's standing pose, or the plain quiet stand it is made of. */
  export type IMountainPose =
    | (IAutoMovieMotionHumanStand.IParams & { hold: number; enter?: never })
    | {
      /**
       * Seconds from the entered stand into the pose.
       *
       * @exclusiveMinimum 0
       */
      enter: number;

      /**
       * Seconds in the pose.
       *
       * @exclusiveMinimum 0
       */
      hold: number;
    };

  /**
   * Stand tall and still on both soles for the authored hold.
   *
   * With `enter`, the knees straighten, the trunk comes upright and the straight arms hang
   * with the palms turned ahead. Without it, the body keeps its quiet stand and its sway.
   *
   * @param props The seconds, or the quiet stand's own parameters.
   * @returns The stand, decided at `settled`. It ends standing.
   * @see https://www.yogajournal.com/poses/mountain-pose/
   */
  export function mountainPose(
    props: IMountainPose,
  ): IAutoMovieMotionHumanPlay {
    if (props.enter === undefined)
      return AutoMovieMotionHumanEveryday.stand(props);
    return {
      name: "mountainPose",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "stance", operation: "support" },
        parts: [],
        policy: { decisive: "settled" },
      },
      binding: {
        timing: {
          phases: [
            { name: "prepare", length: props.enter, event: false },
            { name: "settled", length: props.hold, still: true },
          ],
        },
        operands: {
          stance: AutoMovieMotionHumanBase.support<string>({
            contacts: [
              { effector: { type: "foot", side: "left" } },
              { effector: { type: "foot", side: "right" } },
            ],
            keys: [
              { time: "start", posture: "entered", stop: true },
              { time: "settled", posture: MOUNTAIN, stop: true },
              { time: "end", posture: MOUNTAIN, stop: true },
            ],
            ends: "standing",
          }),
        },
      },
    };
  }

  export interface ILungeExercise extends IRepetition {
    kind: "lunge" | "lungeTwist";
    /** The leg that steps, or steps first when they alternate. */
    side: AutoMovieHumanSide;

    /** Where each foot lands; a step on which both knees bend square when absent. */
    step?: Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>;

    /** Metres the foot clears the floor. */
    lift: number;

    /** The other leg steps in every second repetition. */
    alternate?: boolean;
  }

  export interface ISplitSquatExercise extends IRepetition {
    kind: "splitSquat";

    /** The leg ahead. */
    side: AutoMovieHumanSide;

    /** Where its foot lands; a step on which both knees bend square when absent. */
    step?: IAutoMovieMotionFrameTarget;

    /** Seconds of the step out before the first repetition. */
    enter: number;

    /** Seconds of the step back after the last. */
    release: number;

    /** Metres the foot clears the floor. */
    lift: number;
  }

  export interface IAlternatingLegExercise extends IRepetition {
    kind: "highKnees" | "buttKicks";

    /** The leg that rises first. */
    side: AutoMovieHumanSide;
  }

  export interface IJumpingJackExercise extends Omit<
    IRepetition,
    "tempo" | "enter" | "release"
  > {
    kind: "jumpingJack";

    /** Where the feet land apart; 1.5 half shoulder widths each side of the midline when absent. */
    wide?: IContacts;

    /** The shape as the feet land and leave apart; nearly straight with the arms up when absent. */
    widePose?: IAutoMovieMotionHumanPose.IBodyShape;

    /** Seconds of the first dip out of the stand. */
    enter: number;

    /** The dip with the feet together that brakes a landing and drives the next jump; its own when absent. */
    dip?: IAutoMovieMotionHumanPose.IBodyShape;

    /** Seconds in the air of each jump. */
    flight: number;

    /** Seconds on the floor with the feet apart. */
    bounce: number;
  }

  export interface ISquatExercise extends IRepetition {
    kind: "squat";

    /** How low the hips go: thighs 60, 45 or 0 degrees above level; `parallel` when absent. */
    depth?: IAutoMovieMotionHumanExercise.Depth;
  }

  export type IExercise =
    | ISquatExercise
    | ILungeExercise
    | ISplitSquatExercise
    | IAlternatingLegExercise
    | IJumpingJackExercise;

  /**
   * Lower over planted feet, step into a lunge, alternate raised legs or jump apart and back.
   *
   * Each kind plays its own movement on any body. The kind decides how the feet leave the
   * floor; `rest`, `effort` and the landing places turn it into another exercise of that
   * footwork, such as a lunge to the side. Repetition `n` is at its lowest or widest at
   * `bottom<n>` and back at `top<n>`. In `highKnees` and `buttKicks` the leg rises first: it
   * is up at `top<n>` and down again at `bottom<n>`.
   *
   * @param input The exercise, its count, its seconds and its side.
   * @returns The set, decided at the last effort. It ends standing.
   */
  export function exercise(input: IExercise): IAutoMovieMotionHumanPlay {
    switch (input.kind) {
      case "squat":
        return repeatedExercise({
          ...input,
          name: "exercise",
          side: "right",
          move: authored(SQUATS[input.depth ?? "parallel"], input),
        });
      case "lunge":
      case "lungeTwist":
        return lunged(input);
      case "splitSquat":
        return split(input);
      case "highKnees":
      case "buttKicks":
        return raised(input);
      case "jumpingJack":
        return jumpedApart(input);
    }
  }

  /**
   * Repeat a standing row, or hold a wall sit with both soles planted.
   *
   * Every row plays its own movement on any body. Repetition `n` goes down from
   * `eccentricStart<n>` to `bottom<n>` and up from `concentricStart<n>` to `top<n>`. A row
   * whose effort is a lift, such as a curl or a press, goes up first. A row that neither
   * lowers nor lifts has its effort at `bottom<n>`. A row whose start position is not the
   * stand, such as a bar on the back, takes it over `enter` and leaves it over `release`.
   *
   * A movement of the author's own is played like a row: `kind` is then the two positions,
   * the way that lowers and the places of the hands and of a weight. `MOVES` holds those of
   * the named rows, to start from.
   *
   * A clean or a snatch also passes `pulled<n>` with the bar at the knees, `power<n>` with
   * it at the thighs, `extended<n>` at full stretch, `received<n>` as the feet land and
   * `caught<n>` at its lowest under the bar.
   *
   * @param props The row, its count and seconds, the side that works and any weight; or
   *   the wall, the seconds down, held and up.
   * @returns The set, decided at the last effort, or the wall sit, decided at `seated`.
   */
  export function workout(
    props: IStanding | ILoaded | IBothHands | IOwn | IWallSit,
  ): IAutoMovieMotionHumanPlay {
    if (props.kind === "wallSit") return wallSat(props);
    const { side = "right" } = props;
    const own: boolean = props.effort === undefined && props.rest === undefined;
    if (typeof props.kind === "object") {
      return repeatedExercise({
        ...props,
        name: "workout",
        side,
        move: authored(props.kind, props),
      });
    }
    if (props.kind === "powerClean" || props.kind === "snatch") {
      const lift = FLOOR_LIFTS[props.kind];
      return own
        ? floorLift({ ...props, name: "workout", lift })
        : repeatedExercise({
            ...props,
            name: "workout",
            side,
            move: authored(
              { lowers: "back", rest: lift.start, effort: lift.stood },
              props,
            ),
          });
    }
    return props.kind === "armCircles" && own
      ? circledArms({ ...props, name: "workout" })
      : repeatedExercise({
          ...props,
          name: "workout",
          side,
          move: authored(
            props.kind === "armCircles"
              ? RAISED_ARMS
              : WORKOUT_MOVES[props.kind],
            props,
          ),
        });
  }

  /** Step out within the seconds of the way down and back within those of the way up. */
  function lunged(props: ILungeExercise): IAutoMovieMotionHumanPlay {
    const { kind, side, step, lift, alternate, enter } = props;
    const { rest, effort } = EXERCISE_MOVES[kind];
    const leads = (n: number): AutoMovieHumanSide => alternate && n % 2 === 0
      ? AutoMovieMotionHumanSide.other(side)
      : side;
    return stagedExercise({
      name: "exercise", set: props, lowers: "out", ends: "standing",
      rest: { posture: props.rest ?? rest }, effort: (n) => worked(effort, props, leads(n)),
      contacts: ({ first, repetitions }) => [
        ...(enter === undefined ? [] : bothSoles({ end: first })),
        ...repetitions.flatMap((at): stagedExercise.Contact[] => {
          const lead = leads(at.n);
          const trail = AutoMovieMotionHumanSide.other(lead);
          const until = at.n < repetitions.length ? { end: at.next } : {};
          return [
            { effector: { type: "foot", side: trail, point: "ball" }, kind: "pivot", start: at.leave, end: at.home },
            { effector: { type: "foot", side: trail }, start: at.home, ...until },
            { effector: { type: "foot", side: lead }, target: step?.[lead] ?? ahead(lead, 1), lift, start: at.reached, end: at.turn },
            { effector: { type: "foot", side: lead }, target: entered(lead), lift, start: at.home, ...until },
          ];
        }),
      ],
    });
  }

  /** Step out once, lower and rise between feet that keep their places, and step back. */
  function split(props: ISplitSquatExercise): IAutoMovieMotionHumanPlay {
    const { side, step, lift } = props;
    const { rest, effort } = EXERCISE_MOVES.splitSquat;
    const trail: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
    const stood: stagedExercise.IPosition = { posture: "entered", stop: true };
    return stagedExercise({
      name: "exercise",
      set: props,
      lowers: "out",
      ends: "standing",
      entering: stood,
      leaving: stood,
      rest: { posture: props.rest ?? rest },
      effort: worked(effort, props, side),
      contacts: ({ first, closes }) => [
        ...bothSoles({ end: "entering" }),
        {
          effector: { type: "foot", side },
          target: step ?? ahead(side, 1),
          lift,
          start: first,
          end: closes,
        },
        {
          effector: { type: "foot", side: trail, point: "ball" },
          kind: "pivot",
          start: "entering",
          end: "leaving",
        },
        {
          effector: { type: "foot", side },
          target: entered(side),
          lift,
          start: "leaving",
        },
        { effector: { type: "foot", side: trail }, start: "leaving" },
      ],
    });
  }

  /** Raise one leg and then the other over the foot that stands. */
  function raised(props: IAlternatingLegExercise): IAutoMovieMotionHumanPlay {
    const { kind, side, enter } = props;
    const { rest, effort } = EXERCISE_MOVES[kind];
    const rises = (n: number): AutoMovieHumanSide => n % 2 === 0
      ? AutoMovieMotionHumanSide.other(side)
      : side;
    return stagedExercise({
      name: "exercise", set: props, lowers: "back", ends: "standing",
      rest: { posture: props.rest ?? rest }, effort: (n) => worked(effort, props, rises(n)),
      contacts: ({ first, repetitions }) => [
        ...(enter === undefined ? [] : bothSoles({ end: first })),
        ...repetitions.flatMap((at): stagedExercise.Contact[] => {
          const until = at.n < repetitions.length ? { end: at.next } : {};
          return [
            { effector: { type: "foot", side: AutoMovieMotionHumanSide.other(rises(at.n)) }, start: at.leave, ...until },
            { effector: { type: "foot", side: rises(at.n) }, start: at.home, ...until },
          ];
        }),
      ],
    });
  }

  /** Fly from a dip with the feet together to a dip with them apart, and back, in every repetition. */
  function jumpedApart(props: IJumpingJackExercise): IAutoMovieMotionHumanPlay {
    const {
      count, enter, flight, bounce, pause, manner, wide,
      rest = JUMPING_JACK.together, effort = JUMPING_JACK.apartDip, dip = JUMPING_JACK.dip, widePose = JUMPING_JACK.apart,
    } = props;
    const half = (of: number): IAutoMovieMotionHumanPhases.Length => ({
      type: "part",
      of,
      share: 0.5,
    });
    const together = SIDES.map((side) => ({
      effector: { type: "foot" as const, side },
    }));
    const cut = [
      {
        window: { start: "relax", end: 1 },
        kind: "inertialize",
        entry: 0,
        keep: ["stanceFoot"],
      },
    ] as const;
    return {
      name: "exercise",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "stance", operation: "support" },
        parts: [],
        policy: {
          decisive: `bottom${count}`,
          interrupts: { stand: cut, walk: cut, workout: cut, exercise: cut },
        },
      },
      binding: {
        cycle: { count, first: "takeoffOut", last: "top", boundary: "next" },
        timing: {
          phases: [
            { name: "prepare", length: half(enter), fixed: true, event: false },
            { name: "dipOut", length: half(enter), fixed: true, event: false },
            { name: "takeoffOut", length: flight, fixed: true },
            { name: "landOut", length: half(bounce), fixed: true },
            { name: "bottom", length: half(bounce), fixed: true },
            { name: "takeoffIn", length: flight, fixed: true },
            { name: "landIn", length: half(pause), fixed: true },
            { name: "top", length: half(pause), fixed: true },
          ],
          names: { end: "relax" },
          ...(manner === undefined ? {} : { manner }),
        },
        operands: {
          stance: AutoMovieMotionHumanBase.supportOnClock({
            stances: [
              { time: "start", contacts: together },
              { time: "takeoffOut", contacts: [] },
              {
                time: "landOut",
                contacts: SIDES.map((side) => ({
                  effector: { type: "foot", side },
                  target: wide?.[side] ?? wideStation(side),
                })),
              },
              { time: "takeoffIn", contacts: [] },
              { time: "landIn", contacts: together },
            ],
            flights: [
              { start: "takeoffOut", end: "landOut" },
              { start: "takeoffIn", end: "landIn" },
            ],
            keys: [
              { time: "start", posture: "entered", stop: true },
              { time: "dipOut", posture: dip, stop: true },
              { time: "takeoffOut", posture: rest, stop: false },
              { time: "landOut", posture: widePose, stop: false },
              { time: "bottom", posture: effort, stop: true },
              { time: "takeoffIn", posture: widePose, stop: false },
              { time: "landIn", posture: rest, stop: false },
              { time: "top", posture: dip, stop: true },
              { time: "end", posture: "entered", stop: true },
            ],
            balance: "free",
            ends: "standing",
          }),
        },
      },
    };
  }

  /**
   * The effort over the leg that works. A named exercise states it for the right one, and an
   * author for the one that works first.
   */
  function worked(
    named: IAutoMovieMotionHumanPose.IBodyShape,
    { effort, side }: Pick<IRepetition, "effort"> & { side: AutoMovieHumanSide },
    works: AutoMovieHumanSide,
  ): stagedExercise.IPosition {
    const stated: AutoMovieHumanSide = effort === undefined ? "right" : side;
    return {
      posture: effort ?? named,
      ...(works === stated ? {} : { mirrored: true }),
    };
  }

  function bothSoles(
    until: { end: string },
  ): readonly stagedExercise.Contact[] {
    return SIDES.map((side) => ({
      effector: { type: "foot", side },
      ...until,
    }));
  }

  /** Slide down a wall to the seat, stay on it and come up again. */
  function wallSat(props: IWallSit): IAutoMovieMotionHumanPlay {
    const { seated = WALL_SEATED } = props;
    return {
      name: "wallSit",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "wall", operation: "support" },
        parts: [],
        policy: { decisive: "seated" },
      },
      binding: {
        timing: {
          phases: [
            { name: "enter", length: props.lower },
            { name: "seated", length: props.hold, still: true },
            { name: "release", length: props.rise },
          ],
          names: { end: "relax" },
          ...(props.manner === undefined ? {} : { manner: props.manner }),
        },
        operands: {
          wall: AutoMovieMotionHumanBase.support<string>({
            contacts: [
              { effector: { type: "foot", side: "left" } },
              { effector: { type: "foot", side: "right" } },
              {
                effector: { type: "back" },
                target: props.on,
                start: "seated",
                end: "release",
              },
            ],
            keys: [
              { time: "seated", posture: seated, stop: true },
              ...(props.hold === 0 ? [] : [{ time: "release", posture: seated, stop: true }]),
              { time: "end", posture: "entered" },
            ],
            ends: "standing",
          }),
        },
      },
    };
  }

  /**
   * The movement of an exercise with the shapes the author states in its place.
   *
   * An authored shape states the whole position, so the hands' places, the positions passed
   * on the way and the place of a weight leave with the shape they belonged to.
   */
  function authored(
    move: IExerciseMove,
    { rest, effort }: IRepetition,
  ): IExerciseMove {
    if (rest === undefined && effort === undefined) return move;
    return {
      lowers: move.lowers,
      rest: rest ?? move.rest,
      effort: effort ?? move.effort,
      ...(move.bears === undefined ? {} : { bears: move.bears }),
      ...(move.lifts === undefined ? {} : { lifts: move.lifts }),
    };
  }

  /** The upright body with the palms turned ahead beside the thighs. */
  const MOUNTAIN: IAutoMovieMotionHumanPose.IBodyShape = {
    pitch: 0,
    joints: {
      ...bothKnees(0),
      spine: { flexion: 0 },
      chest: { flexion: 0 },
      ...hanging(0),
      ...turned(1, 0),
    },
  };

  /**
   * The shapes of the two floor holds. A right angle at the hip and arms in line with the
   * trunk make the dog, a straight body the plank; the pitches are authored starts that the
   * places of the palms and feet correct.
   */
  const FLOOR_HOLDS: Readonly<Record<IFloorHold["kind"], IAutoMovieMotionHumanPose.IBodyShape>> = {
    plank: {
      pitch: 75,
      joints: {
        ...bothKnees(0),
        leftUpperLeg: { flexion: 0 },
        rightUpperLeg: { flexion: 0 },
        spine: { flexion: 0 },
        chest: { flexion: 0 },
        ...bothArms({ flexion: 75, abduction: 0 }, 0),
      },
    },
    downwardDog: {
      pitch: 130,
      joints: {
        ...bothKnees(0),
        leftUpperLeg: { flexion: 90 },
        rightUpperLeg: { flexion: 90 },
        spine: { flexion: 0 },
        chest: { flexion: 0 },
        ...bothArms({ flexion: 172, abduction: 0 }, 0),
      },
    },
  };

  /** Arm circles between two shapes of the author's own. */
  const RAISED_ARMS: IExerciseMove = {
    lowers: "out",
    rest: "entered",
    effort: { joints: {} },
  };

  /**
   * Take a straight-arm plank or a downward dog on staged places and hold it.
   *
   * Stage the entry with both palms and feet close to their stations. The
   * four contacts bear throughout, and the slope of the body follows from
   * how far apart they are. A plank uses the toe tips
   * and downward dog uses the soles. It ends on a leaning base at `held` with
   * no cuts. The approach and hold are fixed scene seconds.
   *
   * @param props The staged pose, floor frames and fixed clock.
   * @returns The floor hold.
   */
  export function floorHold(props: IFloorHold): IAutoMovieMotionHumanPlay {
    return {
      name: "floorHold",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "hold", operation: "support" },
        parts: [],
        policy: { decisive: "supported", interrupts: {} },
      },
      binding: {
        timing: {
          phases: [
            {
              name: "approach",
              length: props.approach,
              fixed: true,
              event: false,
            },
            { name: "supported", length: props.hold, fixed: true },
            { name: "held", length: 0 },
          ],
        },
        operands: {
          hold: AutoMovieMotionHumanBase.support<string>({
            contacts: (["left", "right"] as const).flatMap(
              (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
                { effector: { type: "hand", side }, target: props.palms[side] },
                {
                  effector: {
                    type: "foot",
                    side,
                    point: props.kind === "plank" ? "toe" : "sole",
                  },
                  target: props.feet[side],
                },
              ],
            ),
            keys: [
              { time: "start", posture: "entered", stop: true },
              {
                time: "supported",
                posture: props.posture ?? FLOOR_HOLDS[props.kind],
                stop: true,
              },
            ],
            ends: "leaning",
          }),
        },
      },
    };
  }

  /**
   * Hold the body at arm's length from a bar with two fixed grip sites.
   *
   * Stage the entry close to the dead hang. Use distinct reachable sites on
   * the same bar. `supported` opens both grips and `held` marks the
   * end of the fixed hold. A cut at `held` retains both grips.
   *
   * @param props The staged dead hang, both grip sites and the fixed clock.
   * @returns The bar hang.
   */
  export function deadHang(props: IHang): IAutoMovieMotionHumanPlay {
    return AutoMovieMotionHumanApparatus.hold({ ...props, apparatus: "bar" });
  }

  /**
   * Settle into a hang from two still rings and retain both grips.
   *
   * Stage the performer close to the suspended pose, with each ring's
   * own grip site reachable overhead. `supported` opens both grips and
   * `held` marks the end of the hold. The approach and hold are fixed
   * seconds. A cut at `held` preserves the grips.
   *
   * @param props The staged performer, ring sites and fixed seconds.
   * @returns The ring hang.
   */
  export function hangRings(props: IHang): IAutoMovieMotionHumanPlay {
    return AutoMovieMotionHumanApparatus.hold({ ...props, apparatus: "rings" });
  }

  /** A sole beside the midline by 1.5 half shoulder widths, as far ahead as it stands. */
  function wideStation(side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget {
    const from: IAutoMovieMotionFrameTarget = entered(side);
    return {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { shares: { shoulderHalfWidth: side === "left" ? 1.5 : -1.5 } },
      y: { from },
      z: { from },
    };
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

function machineRide(
  name: string,
  { on, seat, feet, hands, ready, count }: IAutoMovieMotionHumanGymMachine.ICycling | IAutoMovieMotionHumanGymMachine.IRowing,
  plan: {
    first: string;
    last: string;
    phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[];
    joints: readonly Omit<IAutoMovieMotionHumanDriveKeys, "prop">[];
    decisive: string;
  },
): IAutoMovieMotionHumanPlay {
  return {
    name,
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "input", name: "seat", operation: "ride" },
      parts: [
        { type: "inputs", name: "drives", as: "machine" },
        { type: "inputs", name: "hands", over: ["base", "machine"] },
      ],
      policy: { decisive: plan.decisive },
    },
    binding: {
      cycle: {
        first: plan.first,
        last: plan.last,
        count,
        boundary: "nextStroke",
      },
      timing: {
        phases: [
          { name: "acquire", length: ready, fixed: true },
          { name: "ready", length: 0, fixed: true },
          ...plan.phases.map((phase) => ({ ...phase, fixed: true })),
        ],
      },
      operands: {
        seat: AutoMovieMotionHumanBase.ride<string>({
          site: { type: "site", entity: on, site: seat },
          posture: "seat",
          feet: {
            left: { type: "site", entity: on, site: feet.left },
            right: { type: "site", entity: on, site: feet.right },
          },
        }),
      },
      groups: {
        hands: (["left", "right"] as const).map((side) =>
          AutoMovieMotionHumanGrip.on<string>({
            side,
            target: { type: "site", entity: on, site: hands[side] },
            time: "ready",
            take: false,
          }),
        ),
        drives: plan.joints.map((joint): IAutoMovieMotionHumanOperand<string> =>
          AutoMovieMotionHumanMechanism.drive({ prop: on, ...joint }),
        ),
      },
    },
  };
}
