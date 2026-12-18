import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanConditioning,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanDriveKey,
  IAutoMovieMotionHumanDriveKeys,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanGymMachine,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesRanged,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanWorkoutLoad,
  IAutoMovieMotionManner,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import { apparatusHold } from "../../../internal/apparatus/apparatusHold";
import { danceFigure } from "../../../internal/dance-choreography/danceFigure";
import { danceTurn } from "../../../internal/dance-choreography/danceTurn";
import { aSkip as skipOnKnees } from "../../../internal/workout-planning/aSkip";
import { floorWorkoutHold } from "../../../internal/workout-planning/floorWorkoutHold";
import { jumpRope as skipRope } from "../../../internal/workout-planning/jumpRope";
import { repeatStance } from "../../../internal/workout-planning/repeatStance";
import { STANDING_WORKOUT_ROWS } from "../../../internal/workout-planning/standing-workout/STANDING_WORKOUT_ROWS";
import { standingExercise } from "../../../internal/workout-planning/standingExercise";
import { wallSit } from "../../../internal/workout-planning/wallSit";
import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEveryday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";
import type { AutoMovieMotionHumanApparatus } from "./AutoMovieMotionHumanApparatus";

/** Standing workouts, staged floor holds and fixed apparatus hangs. */
export namespace AutoMovieMotionHumanWorkout {
  /**
   * Turn a staged rope and skip it with simultaneous take-off and landing.
   *
   * Both hands take the rope's grips before the first turn. The cable passes
   * under the feet at each `ropeUnder<n>`, in the middle of the hop.
   *
   * @param context The standing entry, the rope's grips and rotation, and the
   *   authored seconds of a turn and its flight.
   * @returns The skipped rope.
   * @see https://doi.org/10.5007/1980-0037.2009v11n4p379
   */
  export function jumpRope(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConditioning.IRope>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return skipRope(context);
  }

  /**
   * Turn an exercise bike's crank while the seated rider holds both grips and pedals.
   *
   * @param context The seated rider, the machine's sites and the seconds of a
   *   revolution.
   * @returns The ride, decided at `pedalled`.
   * @see https://doi.org/10.1371/journal.pone.0264346
   */
  export function cycling(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymMachine.ICycling>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { count, period, crank }: IAutoMovieMotionHumanGymMachine.ICycling =
      context.params;
    const turns: readonly number[] = Array.from(
      { length: count },
      (_, index) => index + 1,
    );
    return performMachineRide(context, {
      phases: [
        ...turns.map((n) => ({ name: `drive${n}`, length: period })),
        { name: "pedalled", length: 0 },
      ],
      joints: [
        {
          articulation: crank,
          keys: [
            ...turns.map((n) => ({
              time: `drive${n}`,
              travel: 360 * (n - 1),
              stop: n === 1,
            })),
            { time: "pedalled", travel: 360 * count, stop: true },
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
   * @param context The seated rower, the ergometer's sites and strokes, and the
   *   seconds of each part of a stroke.
   * @returns The rowing, decided at the last `finish<n>`.
   * @see https://www.concept2.com/training/rowing-technique
   */
  export function rowing(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymMachine.IRowing>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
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
    }: IAutoMovieMotionHumanGymMachine.IRowing = context.params;
    const strokes: readonly number[] = Array.from(
      { length: count },
      (_, index) => index + 1,
    );
    const slide = (
      articulation: string,
      stroke: number,
    ): Omit<IAutoMovieMotionHumanDriveKeys, "prop"> => ({
      articulation,
      keys: [
        ...strokes.flatMap((n): IAutoMovieMotionHumanDriveKey[] => [
          { time: `catch${n}`, travel: 0, stop: true },
          { time: `legsEnd${n}`, travel: seatStroke, stop: true },
          { time: `finish${n}`, travel: stroke, stop: true },
          { time: `handsAway${n}`, travel: seatStroke, stop: true },
        ]),
        { time: "returned", travel: 0, stop: true },
      ],
    });
    return performMachineRide(context, {
      phases: [
        ...strokes.flatMap((n) => [
          { name: `catch${n}`, length: legs },
          { name: `legsEnd${n}`, length: pull },
          { name: `finish${n}`, length: handsAway },
          { name: `handsAway${n}`, length: recover },
        ]),
        { name: "returned", length: 0 },
      ],
      joints: [
        slide(seatTravel, seatStroke),
        slide(handleTravel, handleStroke),
      ],
      decisive: `finish${count}`,
    });
  }

  /**
   * Alternate a knee drive with a real hop on the opposite foot.
   *
   * Each repetition loads the support, leaves it at `takeoff<n>`, returns
   * on the same foot at `landed<n>` and regathers the other foot before the
   * next knee drive. The arm angles and phase seconds are authored.
   *
   * @param context The standing entry, first knee and rhythmic key poses.
   * @returns The skips, decided at the last `landed<n>`.
   */
  export function aSkip(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConditioning.ISkip>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return skipOnKnees(context);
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

  /** The workout rows that use a standing entry. */
  export interface IStanding {
    /** Selects the joint keys, cue names and provisional timing. */
    kind: Standing;

    /**
     * Positive whole repetitions. Omit to use the row's default.
     * @minimum 1
     * @multipleOf 1
     */
    count?: number;

    /**
     * Seconds to hold a stretch, arabesque or closed hold, at least zero.
     *
     * @minimum 0
     */
    hold?: number;

    /** Keep the last exercise pose through the end when true. */
    stay?: boolean;

    /** Tempo of the moving phases and scale of the holds. */
    manner?: IAutoMovieMotionManner;

    /** Unloaded entry. Choose a load-capable row to name a held prop. */
    load?: never;
  }

  /** A row with a prop already held in one hand at entry. */
  export interface ILoaded extends Omit<IStanding, "kind" | "load"> {
    /** The row, one whose arms can carry the held prop. */
    kind: SingleHandLoad;

    /** The prop and the hand that already holds it. */
    load: Pick<IAutoMovieMotionHumanWorkoutLoad.IParams, "prop" | "hand">;
  }

  /** A wall sit against an upright wall behind the sitter. */
  export interface IWallSit {
    /** The row. */
    kind: "wallSit";

    /**
     * The upright face of the wall the lower back bears on, standing behind
     * the sitter and facing the way the sitter faces, such as a wall's
     * `face`.
     */
    on: IAutoMovieMotionTarget;

    /**
     * Seconds held seated, at least zero; 30 when absent.
     *
     * @minimum 0
     */
    hold?: number;

    /** Tempo of the way down and up and scale of the hold. */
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

  /**
   * The solo figures of a beat-locked dance: a floor pattern the feet walk,
   * the hips bouncing or swaying over planted feet, or a turn on the spot.
   */
  export type IDance = IDanceSteps | IDancePlanted | IDanceTurn;

  /** A full turn on the spot in pivot steps, one a beat. */
  export interface IDanceTurn extends Pick<
    IAutoMovieMotionHumanDance.IParams,
    "bpm" | "side"
  > {
    /**
     * The turn: a `spin` on the spot, or an `underarmTurn` under the raised
     * hand on the pivot's side, the follower's led turn.
     */
    kind: "spin" | "underarmTurn";

    /**
     * Beats the turn takes, one pivot step a beat, a whole number of at least
     * 3. No measured duration of a social-dance turn backs a default.
     * @minimum 3
     * @multipleOf 1
     */
    count: number;
  }

  /** A floor pattern walked by the feet. */
  export interface IDanceSteps extends Pick<
    IAutoMovieMotionHumanDance.IParams,
    "bpm" | "count" | "lock" | "side" | "manner"
  > {
    /** The pattern: a lateral step-touch or a six-step box. */
    kind: "stepTouch" | "boxStep";
  }

  /** The hips moving on each beat over both feet planted. */
  export interface IDancePlanted extends Pick<
    IAutoMovieMotionHumanDance.IParams,
    "bpm" | "count" | "lock" | "side"
  > {
    /**
     * The figure: the hips dropping into the knees (`bounce`), or travelling
     * over each foot in turn (`sway`).
     */
    kind: "bounce" | "sway";

    /**
     * Metres the hips drop on each beat, or travel from the feet's centre
     * toward each foot; positive, and for a sway no more than half the
     * stance's width.
     * @exclusiveMinimum 0
     */
    excursion: number;
  }

  /**
   * Step through a repeating lateral step-touch or six-step box, or bounce on
   * the spot.
   *
   * Each footprint is placed relative to its own entry foot. A forward step
   * is 0.35 of the hip height, and the box's side step opens the stance by
   * half a shoulder width. A foot swings over the last 80 % of the
   * preceding beat interval, a walking step's swing share, and lands on its
   * beat. In `bounce` both feet stay planted: the hips drop on each beat by
   * the `excursion` and rise to standing again by the next beat's lead-in.
   * The last beat opens a settled hold one beat long and admits cuts to
   * standing, walking or another dance. The figure starts on `side`, else
   * the dancer's dominant foot; the beat fixes the timing, and the
   * manner's extent scales a stepping figure's swing-foot lift. In `sway`
   * both feet stay planted too: the hips travel the `excursion` toward one
   * foot on each beat, alternating from `side`, leaving the middle through
   * the first beat and centring again by the end.
   *
   * A `spin` is a paddle turn: the `side` foot, else the dominant one, turns
   * in place on its ball while the other foot steps around it, landing on
   * each of `count` beats a `count`th of a full turn further, toward the
   * pivot's side; the act then settles one beat on both feet. Through the
   * steps the head leads the turn by 25 degrees and each free arm is carried
   * rounded before the waist. An `underarmTurn` is the same turn under the
   * raised hand on the pivot's side: the hand rises as the `raiseHand`
   * gesture's stroke, stays up through the steps and comes down after the last.
   *
   * @param context The standing entry, figure and tempo or score.
   * @returns The figure with one beat cue per beat, or a turn's `step<k>` at
   *   each landing.
   */
  export function dance(
    context: IAutoMovieMotionHumanActionContext<IDance>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    const { params } = context;
    // A turn's kind is itself a union, so only a switch over both of its
    // kinds narrows the figure to the turn.
    switch (params.kind) {
      case "spin":
      case "underarmTurn":
        return danceTurn({ ...context, params });
      case "stepTouch":
      case "boxStep":
      case "bounce":
      case "sway":
        return danceFigure({ ...context, params });
    }
  }

  /**
   * Hold the yoga mountain pose on the standing base for ten seconds.
   *
   * The provisional hold is the historical mountain-pose row's fixed duration.
   * The stand's sway, support and cuts apply.
   *
   * @param context The occurrence with the stand's optional sway and support.
   * @returns The stand.
   */
  export function mountainPose(
    context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanStand.IParams, "hold">>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanEveryday.stand({
      ...context,
      params: { ...context.params, hold: 10 },
    });
  }

  /**
   * Repeat a standing bodyweight exercise from quiet standing.
   *
   * - `squat`: lowers over both planted feet to the depth's thighs, 60, 45 or
   *   0 degrees above the horizontal, the shanks leaning 15, 25 or 35 degrees
   *   and the trunk pitching 15, 25 or 40, the arms rising ahead.
   * - `lunge`: the `side` foot (right when absent) swings a thigh and a shank
   *   ahead and lands at `plant<n>`; from `lower<n>` the hips come down until
   *   the lead thigh is level and the trailing knee hangs under its hip on
   *   the trailing foot's ball; the hips rise to `push<n>` and from
   *   `recover<n>` the foot swings back beside the other.
   * - `lungeTwist`: the lunge, its lead alternating from `side`, the trunk
   *   turning toward the lead leg on the way down, the lumbar spine 30
   *   degrees and the thoracic 25, with both arms ahead at shoulder height,
   *   and back on the way up; both feet stand on their balls between
   *   repetitions.
   * - `splitSquat`: the `side` foot steps into the lunge's stance over 0.5 s
   *   from `enter`; each repetition lowers to the lunge's bottom and rises
   *   with both feet kept, and from `release` the foot steps back beside the
   *   other, standing on both from `relax` for the pause on top.
   * - `stepUp`: the `side` foot steps onto the `on` surface at `stepOn<n>`, the
   *   other follows it to stand there at `top<n>`, steps back down at
   *   `stepOff<n>`, and the lead foot follows at `down<n>`; each foot on
   *   the surface lies half a forearm and hand in from its near edge. The two
   *   moves up share the concentric seconds and the two down the eccentric
   *   ones.
   * - `highKnees`: one knee rises per repetition until its thigh is level,
   *   alternating from `side`, the arms swinging opposite with bent elbows,
   *   the hips kept over the standing foot; after the last knee the act
   *   stands one more concentric span on both feet, from `settle`.
   * - `buttKicks`: as `highKnees`, the thigh kept 10 degrees ahead of the
   *   hip while the knee folds to 130 degrees (Novacheck 1998, the running
   *   swing's peak), with the ankle pointed, so the heel swings up behind.
   * - `jumpingJack`: the feet jump apart to 1.5 half shoulder widths from the
   *   midline with the arms swept overhead and jump back together, in flight
   *   from `eccentricStart<n>` to `bottom<n>` and from `concentricStart<n>` to
   *   `top<n>`. The balls of the feet bear between the flights.
   *
   * Each repetition but a step-up's emits `eccentricStart<n>`, `bottom<n>`,
   * `concentricStart<n>` and `top<n>`, takes the tempo's eccentric, pause and
   * concentric seconds and pauses on top: 2-0-1 and 0.3 s for the squat, the
   * lunge and the split squat, 2-0.5-1 and 0.3 s for the lunge twist,
   * 2-0-2 for the step-up, 0.35-0-0.35 and none for high knees, 0.3-0-0.3 and none for butt kicks,
   * and for the jumping jack 0.18 s flights, the flight of a 4 cm hop, 0.3 s
   * apart and 0.3 s together. Each moving span is its own trial of the
   * performer's timing, a novice's less regular than an elite's. A cut at
   * `relax` into standing, walking, a workout or another exercise keeps both
   * feet. The angles and seconds are provisional (ACSM's Guidelines, 11th
   * ed.).
   *
   * @param context The standing entry and the exercise.
   * @returns The repetitions with their cues.
   */
  export function exercise(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanExercise.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return standingExercise(context);
  }

  /**
   * Run a keyed exercise cycle on a standing entry, or hold a wall sit.
   *
   * Each repetition emits its departure and arrival cues in order with a
   * one-based suffix, such as `lower1`, `bottom1`, `rise1`, `top1`.
   * `enter` sets up the first pose. `release` returns to the entry unless
   * `stay` is set. At `relax`, cuts to `stand`, `walk` and `workout`
   * keep the stance foot. Start with both feet planted on level ground.
   * The closed hold is a solo ballroom pose. The chest and thigh traps
   * stage the body around a contact cue; a header is
   * `AutoMovieMotionHumanSport.header`, which heads a live ball. Arabesque, leg swings and thigh trap bear
   * on the left foot. Calf raises bear through the balls of the feet. Other
   * rows keep both feet planted. Power clean keys show an unloaded lift
   * with separate extension, catch and standing rack cues; snatch keys show
   * an unloaded wide-grip lift with separate extension, overhead-squat
   * catch and standing `overhead` cues, the arms locked overhead from the
   * catch. A named load
   * follows its existing grip.
   *
   * Row angles and nominal seconds are the workout table's provisional
   * staging values from ACSM's Guidelines, 11th ed., and NSCA's Essentials
   * of Strength Training and Conditioning, 4th ed. Manner scales moving
   * phases and holds through the shared phase clock.
   *
   * A wall sit (`IWallSit`) keeps both feet where they stand: from `enter`
   * the hips travel back and down over 1.5 s until the thighs are level over
   * upright shanks and the lower back bears on the `on` face at `seated`,
   * where it lands on the face's point nearest where it stood lowered by a
   * thigh; it holds `hold` seconds and rises over 1.5 s from `release`, and
   * cuts to `stand`, `walk` and `workout` keep both feet at `relax`.
   *
   * @param context The performer, standing entry and selected exercise.
   * @returns The exercise with its cues.
   */
  export function workout(
    context: IAutoMovieMotionHumanActionContext<IStanding | ILoaded | IWallSit>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { params } = context;
    if (params.kind === "wallSit") return wallSit({ ...context, params });
    const { kind, ...options }: IStanding | ILoaded = params;
    const { steps, ...row }: (typeof STANDING_WORKOUT_ROWS)[Standing] =
      STANDING_WORKOUT_ROWS[kind];
    const [first, ...rest]: typeof steps = steps;
    return repeatStance(
      context,
      { ...row, steps: [varied(first), ...rest.map(varied)] },
      options,
    );

    /** Let each repetition take its own trial of the leg's seconds. */
    function varied(step: typeof first): typeof first {
      return typeof step.seconds === "number"
        ? { ...step, seconds: declareWorkoutSeconds(kind, step.leave, step.seconds) }
        : step;
    }
  }

  /**
   * Retain a staged straight-arm plank or downward dog.
   *
   * Stage the entry near the pose with both palms and feet close to their
   * stations. The four contacts bear throughout. A plank uses the toe tips
   * and downward dog uses the soles. It ends on a leaning base at `held` with
   * no cuts. The approach and hold are fixed scene seconds.
   *
   * @param context The staged pose, floor frames and fixed clock.
   * @returns The floor hold.
   */
  export function floorHold(
    context: IAutoMovieMotionHumanActionContext<IFloorHold>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorWorkoutHold(context);
  }

  /**
   * Hold the body at arm's length from a bar with two fixed grip sites.
   *
   * Stage the entry close to the dead hang. Use distinct reachable sites on
   * the same bar. `supported` opens both grips and `held` marks the
   * end of the fixed hold. A cut at `held` retains both grips.
   *
   * @param context The staged dead hang, both grip sites and the fixed clock.
   * @returns The bar hang.
   */
  export function deadHang(
    context: IAutoMovieMotionHumanActionContext<IHang>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return apparatusHold(context, "bar");
  }

  /**
   * Settle into a hang from two still rings and retain both grips.
   *
   * Stage the performer close to the suspended pose, with each ring's
   * own grip site reachable overhead. `supported` opens both grips and
   * `held` marks the end of the hold. The approach and hold are fixed
   * seconds. A cut at `held` preserves the grips.
   *
   * @param context The staged performer, ring sites and fixed seconds.
   * @returns The ring hang.
   */
  export function hangRings(
    context: IAutoMovieMotionHumanActionContext<IHang>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return apparatusHold(context, "rings");
  }
}

let machineRideMotion:
  | ReturnType<typeof AutoMovieMotionCompiler.human<string, string>>
  | undefined;

function performMachineRide(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanGymMachine.ISites & { ready: number }
  >,
  plan: {
    phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[];
    joints: readonly Omit<IAutoMovieMotionHumanDriveKeys, "prop">[];
    decisive: string;
  },
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const { on, seat, feet, hands, ready } = context.params;
  machineRideMotion ??= AutoMovieMotionCompiler.human<string, string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [
      { type: "inputs", index: 0, over: [0] },
      { type: "inputs", index: 1, over: [0, 1] },
      { type: "inputs", index: 2, over: [0, 1, 2] },
    ],
    policy: {},
  });
  return machineRideMotion(context, {
    decisive: plan.decisive,
    timing: {
      phases: [
        { name: "acquire", length: ready, fixed: true },
        { name: "ready", length: 0, fixed: true },
        ...plan.phases.map((phase) => ({ ...phase, fixed: true })),
      ],
    },
    groups: [
      [
        AutoMovieMotionHumanBase.ride<string>({
          site: { type: "site", entity: on, site: seat },
          posture: "seat",
          feet: {
            left: { type: "site", entity: on, site: feet.left },
            right: { type: "site", entity: on, site: feet.right },
          },
        }),
      ],
      (["left", "right"] as const).map((side) =>
        AutoMovieMotionHumanGrip.on<string>({
          side,
          target: { type: "site", entity: on, site: hands[side] },
          time: "ready",
          take: false,
        }),
      ),
      plan.joints.map((joint) => ({
        type: "drive" as const,
        props: { prop: on, ...joint },
      })),
    ] as readonly (readonly IAutoMovieMotionHumanOperand[])[],
  });
}

const WORKOUT_SCATTER: readonly [number, number] = [0.1, 0.04];

const WORKOUT_SOURCE: IAutoMovieMotionHumanVariation.IRange["source"] = {
  type: "provisional",
  missing:
    "the repetition-to-repetition spread of a leg's seconds in novice and trained lifters at a prescribed tempo",
};

function declareWorkoutSeconds(
  kind: string,
  leg: string,
  seconds: number,
): number | IAutoMovieMotionHumanPhasesRanged {
  return seconds === 0
    ? seconds
    : {
        type: "range",
        range: {
          key: `workout.${kind}.${leg}`,
          novice: seconds,
          elite: seconds,
          unit: "s",
          axis: "timing",
          scatter: WORKOUT_SCATTER,
          source: WORKOUT_SOURCE,
        },
      };
}
