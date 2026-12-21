import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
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
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionHumanWorkoutLoad,
  IAutoMovieMotionManner,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEveryday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanApparatus } from "./AutoMovieMotionHumanApparatus";

type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

/** Standing workouts, staged floor holds and fixed apparatus hangs. */
export namespace AutoMovieMotionHumanWorkout {
  /** A rope turn entered from a planted dip and ending in the same dip. */
  export interface IRope extends Omit<IAutoMovieMotionHumanConditioning.IRope, "cord"> {
    /** Measured or staged joint angles at maximum compression, with no airborne lift. */
    crouch: IAutoMovieMotionHumanExerciseKey.IKey;
  }

  /** Both soles clear the whole driven loop from first takeoff through last landing. */
  export function jumpRope(props: IRope): IPlay {
    const { count, period, flight, enter, prop, rotation } = props;
    const stance: number = (period - flight) / 2;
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
          { name: "takeoff", length: flight / 2, fixed: true },
          { name: "ropeUnder", length: flight / 2, fixed: true },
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
          hops: { type: "support", props: {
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
          } },
          turn: { type: "drive", props: {
            prop, articulation: rotation, advance: 360,
            keys: [
              { time: "turn", travel: 0, firstStop: true },
              { time: "ropeUnder", travel: 180 },
              { time: "end", travel: 360, stop: true },
            ],
          } },
          passage: { type: "keepClear", props: {
            regions: ["soleLeft", "soleRight"],
            obstacle: { type: "entity", entity: prop },
            start: "takeoff1", end: `landed${count}`,
          } },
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
  export function cycling(props: IAutoMovieMotionHumanGymMachine.ICycling): IPlay {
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
  export function rowing(props: IAutoMovieMotionHumanGymMachine.IRowing): IPlay {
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
  export function aSkip(props: ISkip): IPlay {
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
        operands: { skip: {
          type: "support",
          props: { stances, keys, flights, balance: "free", ends: "standing" },
        } },
      },
    };
  }

  /** Rows performed on the entry stance with no loaded-bar constraint. */
  export type Standing =
    | "arabesque"
    | "armCircles"
    | "backSquat"
    | "bentOverRow"
    | "calfRaise"
    | "chestStretch"
    | "chestTrap"
    | "closedHold"
    | "curl"
    | "deadlift"
    | "frontRaise"
    | "frontSquat"
    | "gobletSquat"
    | "goodMorning"
    | "kettlebellSwing"
    | "lateralRaise"
    | "legSwings"
    | "lowBlock"
    | "overheadPress"
    | "powerClean"
    | "risingBlock"
    | "romanianDeadlift"
    | "shrug"
    | "snatch"
    | "streetRock"
    | "thighTrap"
    | "tricepsExtension"
    | "tricepsStretch";

  /** Rows whose arms can carry a prop from one existing hand grip. */
  export type SingleHandLoad =
    | "bentOverRow"
    | "curl"
    | "frontRaise"
    | "lateralRaise"
    | "shrug"
    | "tricepsExtension";

  /** Desired effort and recovery shapes, with an authored tempo in seconds. */
  export interface IRepetition {
    count: number;
    tempo: IAutoMovieMotionHumanExercise.ITempo;
    pause: number;
    effort: IAutoMovieMotionHumanPose.IBodyShape;
    rest: IAutoMovieMotionHumanPose.IBodyShape | "entered";
    manner?: IAutoMovieMotionManner;
  }

  export interface IStanding extends IRepetition {
    kind: Standing;
    /** The working leg for a one-foot row. */
    side?: AutoMovieHumanSide;
    load?: never;
  }

  export interface ILoaded extends Omit<IStanding, "kind" | "load"> {
    kind: SingleHandLoad;
    load: Required<Pick<IAutoMovieMotionHumanWorkoutLoad.IParams, "prop" | "hand">>;
  }

  /** A seated hold against a named upright surface. */
  export interface IWallSit {
    kind: "wallSit";
    on: IAutoMovieMotionTarget;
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
  export function dance(props: IDance): IPlay {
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

  /** Keep the standing support and sway for the authored hold. */
  export function mountainPose(
    props: IAutoMovieMotionHumanStand.IParams & { hold: number },
  ): IPlay {
    return AutoMovieMotionHumanEveryday.stand(props);
  }

  export interface ILungeExercise extends IRepetition {
    kind: "lunge" | "lungeTwist";
    side: AutoMovieHumanSide;
    step: Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>;
    lift: number;
    alternate?: boolean;
  }

  export interface ISplitSquatExercise extends IRepetition {
    kind: "splitSquat";
    side: AutoMovieHumanSide;
    step: IAutoMovieMotionFrameTarget;
    enter: number;
    release: number;
    lift: number;
  }

  export interface IAlternatingLegExercise extends IRepetition {
    kind: "highKnees" | "buttKicks";
    side: AutoMovieHumanSide;
  }

  export interface IJumpingJackExercise extends IRepetition {
    kind: "jumpingJack";
    wide: IContacts;
    widePose: IAutoMovieMotionHumanPose.IBodyShape;
    enter: number;
    dip: IAutoMovieMotionHumanPose.IBodyShape;
    flight: number;
    bounce: number;
  }

  export type IExercise =
    | (IRepetition & { kind: "squat" })
    | ILungeExercise
    | ISplitSquatExercise
    | IAlternatingLegExercise
    | IJumpingJackExercise;

  /** Lower over planted feet, step into a lunge, alternate raised legs or jump apart and back. */
  export function exercise(props: IExercise): IPlay {
    if (props.kind === "squat") return repeated("exercise", props, {});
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
    const opposite = (s: AutoMovieHumanSide): AutoMovieHumanSide => (s === "left" ? "right" : "left");

    if (props.kind === "splitSquat") {
      const trail: AutoMovieHumanSide = opposite(props.side);
      phases.push(
        { name: "prepare", length: props.enter / 2, event: false },
        { name: "stepOut", length: props.enter / 2, event: false },
      );
      contacts.push(
        { effector: { type: "foot", side: props.side }, start: "start", end: "stepOut" },
        { effector: { type: "foot", side: props.side }, target: props.step, lift: props.lift, start: "eccentricStart1", end: "release" },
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
        { name: "release", length: props.release / 2 },
        { name: "settle", length: props.release / 2, event: false },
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
        const lead: AutoMovieHumanSide = props.alternate && i % 2 === 0 ? opposite(props.side) : props.side;
        const trail: AutoMovieHumanSide = opposite(lead);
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
          { effector: { type: "foot", side: lead }, target: props.step[lead], lift: props.lift, start: bot, end: con },
          { effector: { type: "foot", side: lead }, lift: props.lift, start: top, end: next },
        );
        const effort: IAutoMovieMotionHumanPose.IBodyShape = mirrored
          ? mirrorBodyShape(props.effort) : props.effort;
        keys.push(
          { time: ecc, posture: props.rest, stop: true },
          { time: bot, posture: effort, stop: true },
          ...(props.tempo.bottomPauseDuration === 0 ? [] : [
            { time: con, posture: effort, stop: true },
          ]),
          { time: top, posture: props.rest, stop: true },
        );
      }
      keys.push({ time: "end", posture: "entered", stop: true });
    } else if (props.kind === "highKnees" || props.kind === "buttKicks") {
      phases.push({ name: "prepare", length: props.pause, event: false });
      contacts.push(
        { effector: { type: "foot", side: "left" }, start: "start", end: "eccentricStart1" },
        { effector: { type: "foot", side: "right" }, start: "start", end: "eccentricStart1" },
      );
      keys.push({ time: "start", posture: "entered", stop: true });
      for (let i = 1; i <= props.count; ++i) {
        const active: AutoMovieHumanSide = i % 2 === 1 ? props.side : opposite(props.side);
        const stance: AutoMovieHumanSide = opposite(active);
        const mirrored: boolean = active !== props.side;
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
          { effector: { type: "foot", side: stance }, start: ecc, end: next },
          { effector: { type: "foot", side: active }, start: top, end: next },
        );
        const effort: IAutoMovieMotionHumanPose.IBodyShape = mirrored
          ? mirrorBodyShape(props.effort) : props.effort;
        keys.push(
          { time: ecc, posture: props.rest, stop: true },
          { time: bot, posture: effort, stop: true },
          ...(props.tempo.bottomPauseDuration === 0 ? [] : [
            { time: con, posture: effort, stop: true },
          ]),
          { time: top, posture: props.rest, stop: true },
        );
      }
      keys.push({ time: "end", posture: "entered", stop: true });
    } else if (props.kind === "jumpingJack") {
      const wideStance = [
        { effector: { type: "foot", side: "left" }, target: props.wide.left },
        { effector: { type: "foot", side: "right" }, target: props.wide.right },
      ] as const;
      phases.push(
        { name: "prepare", length: props.enter / 2, fixed: true, event: false },
        { name: "dipOut", length: props.enter / 2, fixed: true, event: false },
      );
      stances.push({ time: "start", contacts: bothFeet });
      keys.push(
        { time: "start", posture: "entered", stop: true },
        { time: "dipOut", posture: props.dip, stop: true },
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
          { name: landOut, length: props.bounce / 2, fixed: true },
          { name: bot, length: props.bounce / 2, fixed: true },
          { name: takeoffIn, length: props.flight, fixed: true },
          { name: landIn, length: props.pause / 2, fixed: true },
          { name: top, length: props.pause / 2, fixed: true },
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
          { time: landOut, posture: props.widePose, stop: false },
          { time: bot, posture: props.effort, stop: true },
          { time: takeoffIn, posture: props.widePose, stop: false },
          { time: landIn, posture: props.rest, stop: false },
          { time: top, posture: props.dip, stop: true },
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
          decisive: `bottom${props.count}`,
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
            ? {
              type: "support",
              props: { stances, keys, flights, balance: "free" as const, ends: "standing" },
            }
            : AutoMovieMotionHumanBase.support<string>({ contacts, keys, ends: "standing" }),
        },
      },
    };
  }

  /** Repeat a standing row or hold a wall sit with both soles planted. */
  export function workout(props: IStanding | ILoaded | IWallSit): IPlay {
    if (props.kind !== "wallSit") return repeated("workout", props, props);
    const seated: IAutoMovieMotionHumanPose.IBodyShape = {
      pitch: 0, joints: {
        leftUpperLeg: { flexion: 90 }, rightUpperLeg: { flexion: 90 },
        leftLowerLeg: { flexion: 90 }, rightLowerLeg: { flexion: 90 },
      },
    };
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

  function repeated(
    name: string,
    props: IRepetition,
    options: { kind?: Standing; side?: AutoMovieHumanSide; load?: ILoaded["load"] },
  ): IPlay {
    const { count, tempo, effort, rest, manner } = props;
    const { kind, side, load } = options;
    const contacts: IAutoMovieMotionHumanBase.ISupportContact<string>[] =
      (["left", "right"] as const).map((leg) => ({
        effector: { type: "foot", side: leg, point: kind === "calfRaise" ? "ball" : "sole" },
        ...(leg === side && (kind === "arabesque" || kind === "legSwings" || kind === "thighTrap") ? { start: "top", end: "next" } : {}),
      }));
    const cut = [{
      window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0, keep: ["stanceFoot"],
    }] as const;
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "stance", operation: "support" },
        parts: load === undefined ? [] : [
          { type: "input", name: "weight", operation: "custodyCarry", over: ["base"] },
        ],
        policy: {
          decisive: `bottom${count}`,
          interrupts: { stand: cut, walk: cut, workout: cut, exercise: cut },
        },
      },
      binding: {
        cycle: { count, first: "eccentricStart", last: "top", boundary: "next" },
        timing: {
          phases: [
            { name: "eccentricStart", length: tempo.eccentricDuration },
            { name: "bottom", length: tempo.bottomPauseDuration, still: true },
            { name: "concentricStart", length: tempo.concentricDuration },
            { name: "top", length: props.pause, still: true },
          ],
          names: { start: "enter", eccentricStart: "lower", concentricStart: "rise", end: "relax" },
          ...(manner === undefined ? {} : { manner }),
        },
        operands: {
          stance: AutoMovieMotionHumanBase.support<string>({
            contacts,
            keys: [
              ...(props.pause === 0 ? [{ time: "start", posture: rest, stop: true }] : [
                { time: "eccentricStart", posture: rest, stop: true },
              ]),
              { time: "bottom", posture: effort, stop: true },
              ...(tempo.bottomPauseDuration === 0 ? [] : [
                { time: "concentricStart", posture: effort, stop: true },
              ]),
              { time: "top", posture: rest, stop: true },
            ],
            ends: "standing",
          }),
          ...(load === undefined ? {} : {
            weight: {
              type: "custodyCarry" as const,
              props: { prop: load.prop, sides: [load.hand], start: "start", end: "end" },
            },
          }),
        },
      },
    };
  }

  /**
   * Retain a staged straight-arm plank or downward dog.
   *
   * Stage the entry near the pose with both palms and feet close to their
   * stations. The four contacts bear throughout. A plank uses the toe tips
   * and downward dog uses the soles. It ends on a leaning base at `held` with
   * no cuts. The approach and hold are fixed scene seconds.
   *
   * @param props The staged pose, floor frames and fixed clock.
   * @returns The floor hold.
   */
  export function floorHold(props: IFloorHold): IPlay {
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
            keys: [{ time: "supported", posture: "entered", stop: true }],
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
  export function deadHang(props: IHang): IPlay {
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
  export function hangRings(props: IHang): IPlay {
    return AutoMovieMotionHumanApparatus.hold({ ...props, apparatus: "rings" });
  }
}

function mirrorBodyShape(
  shape: IAutoMovieMotionHumanPose.IBodyShape,
): IAutoMovieMotionHumanPose.IBodyShape {
  const joints: IAutoMovieMotionHumanPose.IBodyShape["joints"] = {};
  const negateAngle = (
    angle: IAutoMovieMotionHumanPose.Angle,
  ): IAutoMovieMotionHumanPose.Angle =>
    typeof angle === "number"
      ? -angle
      : "share" in angle && typeof angle.share === "number"
        ? { ...angle, share: -angle.share }
        : angle;
  for (const [bone, value] of Object.entries(shape.joints) as [
    AutoMovieHumanoidBone,
    NonNullable<IAutoMovieMotionHumanPose.IBodyShape["joints"][AutoMovieHumanoidBone]>,
  ][]) {
    const mirrored: AutoMovieHumanoidBone = bone.startsWith("left")
      ? (`right${bone.slice(4)}` as AutoMovieHumanoidBone)
      : bone.startsWith("right")
        ? (`left${bone.slice(5)}` as AutoMovieHumanoidBone)
        : bone;
    if (mirrored !== bone) {
      joints[mirrored] = value;
      continue;
    }
    if ("0" in value) {
      joints[bone] = [value[0], negateAngle(value[1]), negateAngle(value[2])];
    } else {
      joints[bone] = {
        ...value,
        ...(value.abduction === undefined ? {} : { abduction: negateAngle(value.abduction) }),
        ...(value.twist === undefined ? {} : { twist: negateAngle(value.twist) }),
      };
    }
  }
  return {
    ...shape,
    ...(typeof shape.yaw === "number" ? { yaw: -shape.yaw } : {}),
    ...(typeof shape.roll === "number" ? { roll: -shape.roll } : {}),
    joints,
  };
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
): IPlay {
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
        drives: plan.joints.map((joint): IAutoMovieMotionHumanOperand<string> => ({
          type: "drive", props: { prop: on, ...joint },
        })),
      },
    },
  };
}
