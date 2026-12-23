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
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionManner,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { circledArms } from "../../../internal/exercise/circledArms";
import { EXERCISE_MOVES } from "../../../internal/exercise/EXERCISE_MOVES";
import { JUMPING_JACK } from "../../../internal/exercise/JUMPING_JACK";
import { SQUATS } from "../../../internal/exercise/SQUATS";
import { WALL_SEATED } from "../../../internal/exercise/WALL_SEATED";
import { bothArms } from "../../../internal/exercise/shapes/bothArms";
import { bothKnees } from "../../../internal/exercise/shapes/bothKnees";
import { hanging } from "../../../internal/exercise/shapes/hanging";
import { turned } from "../../../internal/exercise/shapes/turned";
import { FLOOR_LIFTS } from "../../../internal/exercise/FLOOR_LIFTS";
import { floorLift } from "../../../internal/exercise/floorLift";
import type { IExerciseLoad } from "../../../internal/exercise/IExerciseLoad";
import type { IExerciseMove } from "../../../internal/exercise/IExerciseMove";
import { repeatedExercise } from "../../../internal/exercise/repeatedExercise";
import { WORKOUT_MOVES } from "../../../internal/exercise/WORKOUT_MOVES";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanEveryday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanApparatus } from "./AutoMovieMotionHumanApparatus";
import { AutoMovieMotionHumanMechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanClearance } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanClearance";

/** Standing workouts, staged floor holds and fixed apparatus hangs. */
export namespace AutoMovieMotionHumanWorkout {
  /** A rope turn entered from a planted dip and ending in the same dip. */
  export interface IRope extends Omit<IAutoMovieMotionHumanConditioning.IRope, "cord"> {
    /** Measured or staged joint angles at maximum compression, with no airborne lift. */
    crouch: IAutoMovieMotionHumanExerciseKey.IKey;
  }

  /** Both soles clear the whole driven loop from first takeoff through last landing. */
  export function jumpRope(props: IRope): IAutoMovieMotionHumanPlay {
    const { count, period, flight, enter, prop, rotation } = props;
    // The feet bear for the rest of a turn, half of it before the flight and half after.
    const stance: IAutoMovieMotionHumanPhases.Length = {
      type: "part", share: 0.5,
      of: { type: "split", of: period, lead: flight, exact: true, take: "rest" },
    };
    const air: IAutoMovieMotionHumanPhases.Length = { type: "part", of: flight, share: 0.5 };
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
  export function cycling(props: IAutoMovieMotionHumanGymMachine.ICycling): IAutoMovieMotionHumanPlay {
    return machineRide("cycling", props, {
      first: "drive", last: "drive",
      phases: [
        { name: "drive", length: props.period },
        { name: "pedalled", length: 0 },
      ],
      joints: [{
        articulation: props.crank, advance: 360,
        keys: [
          { time: "drive", travel: 0, firstStop: true },
          { time: "pedalled", travel: 360, stop: true },
        ],
      }],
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
  export function rowing(props: IAutoMovieMotionHumanGymMachine.IRowing): IAutoMovieMotionHumanPlay {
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
  export interface ISkip extends Omit<IAutoMovieMotionHumanConditioning.ISkip, "count"> {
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
          leftLowerArm: { flexion: arms[2] }, rightLowerArm: { flexion: arms[2] },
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
    stances.push({ time: "end", contacts: [
      { effector: { type: "foot", side: "left" } },
      { effector: { type: "foot", side: "right" } },
    ] });
    return {
      name: "aSkip",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "skip", operation: "support" },
        parts: [], policy: { decisive: `landed${second}${props.pairs}` },
      },
      binding: {
        cycle: {
          count: props.pairs, first: `drive${first}`, last: `absorbed${second}`, boundary: "next",
        },
        timing: { phases },
        operands: { skip: AutoMovieMotionHumanBase.supportOnClock({ stances, keys, flights, balance: "free", ends: "standing" }) },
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
  export interface IBothHands extends Omit<IStanding, "kind" | "load" | "enter"> {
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

  export type IDance = IDanceSteps | IDancePlanted | IDancePivot;

  /** Request each authored landing from the tempo or the supplied cue track. */
  export function dance(props: IDance): IAutoMovieMotionHumanPlay {
    const { beats, bpm, lock, lead } = props;
    const source: IAutoMovieMotionHumanPhases.IBeatSource = lock === undefined
      ? { type: "tempo", bpm, offset: "interval" }
      : { type: "cues", entity: lock.of, event: lock.event, mode: lock.mode };
    const count: number = beats.length;
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "prepare", length: { type: "beat", source, count, index: 0, lead, closing: bpm } },
      ...beats.flatMap(({ leave, time }, index): IAutoMovieMotionHumanPhases.IPhase[] => [
        { name: leave, length: { type: "beat", source, count, index, closing: bpm } },
        { name: time, length: {
          type: "beat", source, count, index: index + 1, closing: bpm,
          ...(index + 1 < count ? { lead } : {}),
        } },
      ]),
    ];
    if (props.kind === "spin" || props.kind === "underarmTurn") {
      const other: AutoMovieHumanSide = props.pivot === "left" ? "right" : "left";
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
    const movement: Omit<IAutoMovieMotionHumanBase.IFootwork<string>, "phases"> = {
      start: "start", end: "end", steps: [],
    };
    switch (props.kind) {
      case "stepTouch":
      case "boxStep":
        movement.steps = props.beats;
        movement.lift = props.lift;
        break;
      case "bounce":
        movement.sink = beats.flatMap(({ leave, time }) => [
          { time: leave, depth: 0 }, { time, depth: props.excursion },
        ]);
        break;
      case "sway":
        movement.weight = [
          ...beats.map(({ side, time }) => ({ side, time, share: { metres: props.excursion } })),
          { time: "end", side: beats[0].side, share: 0 },
        ];
        break;
    }
    return {
      name: "dance",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "figure", operation: "footwork" },
        parts: [], policy: { decisive: beats[count - 1]!.time },
      },
      binding: {
        timing: { phases },
        operands: { figure: AutoMovieMotionHumanBase.footwork<string>(movement) },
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
  export function mountainPose(props: IMountainPose): IAutoMovieMotionHumanPlay {
    if (props.enter === undefined) return AutoMovieMotionHumanEveryday.stand(props);
    return {
      name: "mountainPose",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "stance", operation: "support" },
        parts: [], policy: { decisive: "settled" },
      },
      binding: {
        timing: { phases: [
          { name: "prepare", length: props.enter, event: false },
          { name: "settled", length: props.hold, still: true },
        ] },
        operands: {
          stance: AutoMovieMotionHumanBase.support<string>({
            contacts: [{ effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } }],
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

  export interface IJumpingJackExercise extends IRepetition {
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
   * Each kind plays its own movement on any body. Repetition `n` is at its lowest or widest
   * at `bottom<n>` and back at `top<n>`. In `highKnees` and `buttKicks` the leg rises first:
   * it is up at `top<n>` and down again at `bottom<n>`.
   *
   * @param input The exercise, its count, its seconds and its side.
   * @returns The set, decided at the last effort. It ends standing.
   */
  export function exercise(input: IExercise): IAutoMovieMotionHumanPlay {
    if (input.kind === "squat")
      return repeatedExercise({
        ...input, name: "exercise", side: "right", move: authored(SQUATS[input.depth ?? "parallel"], input),
      });
    const own = input.kind === "jumpingJack"
      ? { rest: JUMPING_JACK.together, effort: JUMPING_JACK.apartDip } : EXERCISE_MOVES[input.kind];
    const props = { ...input, rest: input.rest ?? own.rest, effort: input.effort ?? own.effort };
    const cut = [{
      window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0, keep: ["stanceFoot"],
    }] as const;
    const bothFeet = [
      { effector: { type: "foot", side: "left" } },
      { effector: { type: "foot", side: "right" } },
    ] as const;
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [];
    const contacts: IAutoMovieMotionHumanBase.ISupportContact<string>[] = [];
    const stances: IAutoMovieMotionHumanPartSupport.IStance<string>[] = [];
    const keys: IAutoMovieMotionHumanBase.ISupportKey<string>[] = [];
    const flights: IAutoMovieMotionHumanBase.ISupportFlight<string>[] = [];
    const half = (of: number): IAutoMovieMotionHumanPhases.Length => ({ type: "part", of, share: 0.5 });

    if (props.kind === "splitSquat") {
      const trail: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(props.side);
      phases.push(
        { name: "prepare", length: half(props.enter), event: false },
        { name: "stepOut", length: half(props.enter), event: false },
      );
      contacts.push(
        { effector: { type: "foot", side: props.side }, start: "start", end: "stepOut" },
        { effector: { type: "foot", side: props.side }, target: props.step ?? longStep(props.side), lift: props.lift, start: "eccentricStart1", end: "release" },
        { effector: { type: "foot", side: props.side }, lift: props.lift, start: "settle", end: "end" },
        { effector: { type: "foot", side: trail }, start: "start", end: "stepOut" },
        { effector: { type: "foot", side: trail, point: "ball" }, kind: "pivot", start: "stepOut", end: "settle" },
        { effector: { type: "foot", side: trail }, start: "settle", end: "end" },
      );
      keys.push(
        { time: "start", posture: "entered", stop: true },
        { time: "stepOut", posture: "entered", stop: true },
      );
      for (let i = 1; i <= props.count; ++i) {
        const ecc = `eccentricStart${i}`;
        const bot = `bottom${i}`;
        const con = `concentricStart${i}`;
        const top = `top${i}`;
        phases.push(
          { name: ecc, length: props.tempo.eccentricDuration },
          { name: bot, length: props.tempo.bottomPauseDuration, still: true },
          { name: con, length: props.tempo.concentricDuration },
          { name: top, length: props.pause, still: true },
        );
        keys.push(
          { time: ecc, posture: props.rest, stop: true },
          { time: bot, posture: props.effort, stop: true },
          ...(props.tempo.bottomPauseDuration === 0 ? [] : [{ time: con, posture: props.effort, stop: true }]),
          { time: top, posture: props.rest, stop: true },
        );
      }
      phases.push(
        { name: "release", length: half(props.release) },
        { name: "settle", length: half(props.release), event: false },
      );
      keys.push(
        { time: "release", posture: props.rest, stop: true },
        { time: "settle", posture: "entered", stop: true },
        { time: "end", posture: "entered", stop: true },
      );
    } else if (props.kind === "lunge" || props.kind === "lungeTwist") {
      phases.push({ name: "prepare", length: props.pause, event: false });
      contacts.push(
        { effector: { type: "foot", side: "left" }, start: "start", end: "eccentricStart1" },
        { effector: { type: "foot", side: "right" }, start: "start", end: "eccentricStart1" },
      );
      keys.push({ time: "start", posture: "entered", stop: true });
      for (let i = 1; i <= props.count; ++i) {
        const lead: AutoMovieHumanSide = props.alternate && i % 2 === 0 ? AutoMovieMotionHumanSide.other(props.side) : props.side;
        const trail: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(lead);
        const mirrored: boolean = lead !== props.side;
        const ecc = `eccentricStart${i}`;
        const bot = `bottom${i}`;
        const con = `concentricStart${i}`;
        const top = `top${i}`;
        const next: string = i < props.count ? `eccentricStart${i + 1}` : "end";
        phases.push(
          { name: ecc, length: props.tempo.eccentricDuration },
          { name: bot, length: props.tempo.bottomPauseDuration, still: true },
          { name: con, length: props.tempo.concentricDuration },
          { name: top, length: props.pause, still: true },
        );
        contacts.push(
          { effector: { type: "foot", side: trail, point: "ball" }, kind: "pivot", start: ecc, end: top },
          { effector: { type: "foot", side: trail }, start: top, end: next },
          { effector: { type: "foot", side: lead }, target: props.step?.[lead] ?? longStep(lead), lift: props.lift, start: bot, end: con },
          { effector: { type: "foot", side: lead }, lift: props.lift, start: top, end: next },
        );
        const mirror = mirrored ? { mirrored: true as const } : {};
        keys.push(
          { time: ecc, posture: props.rest, stop: true },
          { time: bot, posture: props.effort, ...mirror, stop: true },
          ...(props.tempo.bottomPauseDuration === 0 ? [] : [
            { time: con, posture: props.effort, ...mirror, stop: true },
          ]),
          { time: top, posture: props.rest, stop: true },
        );
      }
      keys.push({ time: "end", posture: "entered", stop: true });
    } else if (props.kind === "highKnees" || props.kind === "buttKicks") {
      phases.push({ name: "prepare", length: props.pause, event: false });
      contacts.push(
        { effector: { type: "foot", side: "left" }, start: "start", end: "concentricStart1" },
        { effector: { type: "foot", side: "right" }, start: "start", end: "concentricStart1" },
      );
      keys.push({ time: "start", posture: "entered", stop: true });
      for (let i = 1; i <= props.count; ++i) {
        const active: AutoMovieHumanSide = i % 2 === 1 ? props.side : AutoMovieMotionHumanSide.other(props.side);
        const stance: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(active);
        const mirrored: boolean = active !== props.side;
        const lift = `concentricStart${i}`;
        const top = `top${i}`;
        const lower = `eccentricStart${i}`;
        const bottom = `bottom${i}`;
        const next: string = i < props.count ? `concentricStart${i + 1}` : "end";
        phases.push(
          { name: lift, length: props.tempo.concentricDuration },
          { name: top, length: props.pause, still: true },
          { name: lower, length: props.tempo.eccentricDuration },
          { name: bottom, length: props.tempo.bottomPauseDuration, still: true },
        );
        contacts.push(
          { effector: { type: "foot", side: stance }, start: lift, end: next },
          { effector: { type: "foot", side: active }, start: bottom, end: next },
        );
        const mirror = mirrored ? { mirrored: true as const } : {};
        keys.push(
          { time: lift, posture: props.rest, stop: true },
          { time: top, posture: props.effort, ...mirror, stop: true },
          ...(props.pause === 0 ? [] : [
            { time: lower, posture: props.effort, ...mirror, stop: true },
          ]),
          { time: bottom, posture: props.rest, stop: true },
        );
      }
      keys.push({ time: "end", posture: "entered", stop: true });
    } else if (props.kind === "jumpingJack") {
      const { dip = JUMPING_JACK.dip, widePose = JUMPING_JACK.apart, wide } = props;
      const wideStance = (["left", "right"] as const).map((side) => ({
        effector: { type: "foot" as const, side }, target: wide?.[side] ?? wideStation(side),
      }));
      phases.push(
        { name: "prepare", length: half(props.enter), fixed: true, event: false },
        { name: "dipOut", length: half(props.enter), fixed: true, event: false },
      );
      stances.push({ time: "start", contacts: bothFeet });
      keys.push(
        { time: "start", posture: "entered", stop: true },
        { time: "dipOut", posture: dip, stop: true },
      );
      for (let i = 1; i <= props.count; ++i) {
        const takeoffOut = `takeoffOut${i}`;
        const landOut = `landOut${i}`;
        const bot = `bottom${i}`;
        const takeoffIn = `takeoffIn${i}`;
        const landIn = `landIn${i}`;
        const top = `top${i}`;
        phases.push(
          { name: takeoffOut, length: props.flight, fixed: true },
          { name: landOut, length: half(props.bounce), fixed: true },
          { name: bot, length: half(props.bounce), fixed: true },
          { name: takeoffIn, length: props.flight, fixed: true },
          { name: landIn, length: half(props.pause), fixed: true },
          { name: top, length: half(props.pause), fixed: true },
        );
        stances.push(
          { time: takeoffOut, contacts: [] },
          { time: landOut, contacts: wideStance },
          { time: takeoffIn, contacts: [] },
          { time: landIn, contacts: bothFeet },
        );
        flights.push({ start: takeoffOut, end: landOut }, { start: takeoffIn, end: landIn });
        keys.push(
          { time: takeoffOut, posture: props.rest, stop: false },
          { time: landOut, posture: widePose, stop: false },
          { time: bot, posture: props.effort, stop: true },
          { time: takeoffIn, posture: widePose, stop: false },
          { time: landIn, posture: props.rest, stop: false },
          { time: top, posture: dip, stop: true },
        );
      }
      keys.push({ time: "end", posture: "entered", stop: true });
    }

    return {
      name: "exercise",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "stance", operation: "support" },
        parts: [],
        policy: {
          decisive: `${props.kind === "highKnees" || props.kind === "buttKicks" ? "top" : "bottom"}${props.count}`,
          interrupts: { stand: cut, walk: cut, workout: cut, exercise: cut },
        },
      },
      binding: {
        timing: {
          phases,
          names: { end: "relax" },
          ...(props.manner === undefined ? {} : { manner: props.manner }),
        },
        operands: {
          stance: flights.length
            ? AutoMovieMotionHumanBase.supportOnClock({ stances, keys, flights, balance: "free" as const, ends: "standing" })
            : AutoMovieMotionHumanBase.support<string>({ contacts, keys, ends: "standing" }),
        },
      },
    };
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
   * A clean or a snatch also passes `pulled<n>` with the bar at the knees, `power<n>` with
   * it at the thighs, `extended<n>` at full stretch, `received<n>` as the feet land and
   * `caught<n>` at its lowest under the bar.
   *
   * @param props The row, its count and seconds, the side that works and any weight; or
   *   the wall, the seconds down, held and up.
   * @returns The set, decided at the last effort, or the wall sit, decided at `seated`.
   */
  export function workout(
    props: IStanding | ILoaded | IBothHands | IWallSit,
  ): IAutoMovieMotionHumanPlay {
    if (props.kind !== "wallSit") {
      const { side = "right" } = props;
      const own: boolean = props.effort === undefined && props.rest === undefined;
      if (props.kind === "powerClean" || props.kind === "snatch") {
        const lift = FLOOR_LIFTS[props.kind];
        return own ? floorLift({ ...props, name: "workout", lift }) : repeatedExercise({
          ...props, name: "workout", side,
          move: authored({ lowers: "back", rest: lift.start, effort: lift.stood }, props),
        });
      }
      return props.kind === "armCircles" && own
        ? circledArms({ ...props, name: "workout" })
        : repeatedExercise({
          ...props, name: "workout", side,
          move: authored(props.kind === "armCircles" ? RAISED_ARMS : WORKOUT_MOVES[props.kind], props),
        });
    }
    const { seated = WALL_SEATED } = props;
    return {
      name: "wallSit",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "wall", operation: "support" },
        parts: [], policy: { decisive: "seated" },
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
              { effector: { type: "back" }, target: props.on, start: "seated", end: "release" },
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
  function authored(move: IExerciseMove, { rest, effort }: IRepetition): IExerciseMove {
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
    joints: { ...bothKnees(0), spine: { flexion: 0 }, chest: { flexion: 0 }, ...hanging(0), ...turned(1, 0) },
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
        ...bothKnees(0), leftUpperLeg: { flexion: 0 }, rightUpperLeg: { flexion: 0 },
        spine: { flexion: 0 }, chest: { flexion: 0 }, ...bothArms({ flexion: 75, abduction: 0 }, 0),
      },
    },
    downwardDog: {
      pitch: 130,
      joints: {
        ...bothKnees(0), leftUpperLeg: { flexion: 90 }, rightUpperLeg: { flexion: 90 },
        spine: { flexion: 0 }, chest: { flexion: 0 }, ...bothArms({ flexion: 172, abduction: 0 }, 0),
      },
    },
  };

  /** Arm circles between two shapes of the author's own. */
  const RAISED_ARMS: IExerciseMove = { lowers: "out", rest: "entered", effort: { joints: {} } };

  /** A sole a thigh and a shank ahead of where it stands: both knees bend square between the feet. */
  function longStep(side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget {
    return {
      type: "proportional", of: { type: "site", site: sided("sole", side) }, axes: "heading",
      z: { shares: { thigh: 1, shank: 1 } },
    };
  }

  /** A sole beside the midline by 1.5 half shoulder widths, as far ahead as it stands. */
  function wideStation(side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget {
    const from: IAutoMovieMotionFrameTarget = { type: "site", site: sided("sole", side) };
    return {
      type: "proportional", of: { type: "root" }, axes: "heading",
      x: { shares: { shoulderHalfWidth: side === "left" ? 1.5 : -1.5 } },
      y: { from }, z: { from },
    };
  }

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
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "hold", operation: "support" },
        parts: [],
        policy: { decisive: "supported", interrupts: {} },
      },
      binding: {
        timing: { phases: [
          { name: "approach", length: props.approach, fixed: true, event: false },
          { name: "supported", length: props.hold, fixed: true },
          { name: "held", length: 0 },
        ] },
        operands: {
          hold: AutoMovieMotionHumanBase.support<string>({
            contacts: (["left", "right"] as const).flatMap(
              (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
                { effector: { type: "hand", side }, target: props.palms[side] },
                {
                  effector: { type: "foot", side, point: props.kind === "plank" ? "toe" : "sole" },
                  target: props.feet[side],
                },
              ],
            ),
            keys: [
              { time: "start", posture: "entered", stop: true },
              { time: "supported", posture: props.posture ?? FLOOR_HOLDS[props.kind], stop: true },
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
}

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
      type: "human", timing: { type: "input" },
      base: { type: "input", name: "seat", operation: "ride" },
      parts: [
        { type: "inputs", name: "drives", as: "machine" },
        { type: "inputs", name: "hands", over: ["base", "machine"] },
      ],
      policy: { decisive: plan.decisive },
    },
    binding: {
      cycle: { first: plan.first, last: plan.last, count, boundary: "nextStroke" },
      timing: { phases: [
        { name: "acquire", length: ready, fixed: true },
        { name: "ready", length: 0, fixed: true },
        ...plan.phases.map((phase) => ({ ...phase, fixed: true })),
      ] },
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
            side, target: { type: "site", entity: on, site: hands[side] },
            time: "ready", take: false,
          }),
        ),
        drives: plan.joints.map((joint): IAutoMovieMotionHumanOperand<string> => AutoMovieMotionHumanMechanism.drive({ prop: on, ...joint })),
      },
    },
  };
}
