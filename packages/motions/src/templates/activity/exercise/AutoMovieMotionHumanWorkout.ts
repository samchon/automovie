import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanConditioning,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanDriveKeys,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanGymMachine,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPose,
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

import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { danceFigure } from "../../../internal/dance-choreography/danceFigure";
import { danceTurn } from "../../../internal/dance-choreography/danceTurn";
import { jumpRope as skipRope } from "../../../internal/workout-planning/jumpRope";
import { repeatStance } from "../../../internal/workout-planning/repeatStance";
import { STANDING_WORKOUT_ROWS } from "../../../internal/workout-planning/standing-workout/STANDING_WORKOUT_ROWS";
import { standingExercise } from "../../../internal/workout-planning/standingExercise";
import { wallSit } from "../../../internal/workout-planning/wallSit";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEveryday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanApparatus } from "./AutoMovieMotionHumanApparatus";

type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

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

    /**
     * The working leg of a row that works one leg (arabesque, leg swings,
     * thigh trap); the dominant foot when absent.
     */
    side?: AutoMovieHumanSide;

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

  /** Keep the standing support and sway for the authored hold. */
  export function mountainPose(
    props: IAutoMovieMotionHumanStand.IParams & { hold: number },
  ): IPlay {
    return AutoMovieMotionHumanEveryday.stand(props);
  }

  /**
   * Repeat a standing bodyweight exercise from quiet standing.
   *
   * - `squat`: lowers over both planted feet to the depth's thighs, 60, 45 or
   *   0 degrees above the horizontal, the shanks leaning 15, 25 or 35 degrees
   *   and the trunk pitching 15, 25 or 40, the arms rising ahead.
   * - `lunge`: the `side` foot (the dominant one when absent) swings a thigh and a shank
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
   * on the foot opposite `side`, the dominant foot working when it is absent. Calf raises bear through the balls of the feet. Other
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
    const { kind, side, ...options }: IStanding | ILoaded = params;
    const { steps, ...row }: (typeof STANDING_WORKOUT_ROWS)[Standing] =
      STANDING_WORKOUT_ROWS[kind];
    const [first, ...rest]: typeof steps = steps;
    return repeatStance(
      context,
      { ...row, steps: [varied(first), ...rest.map(varied)] },
      {
        ...options,
        ...(row.working === undefined
          ? {}
          : { side: side ?? { type: "dominant", limb: row.working } }),
      },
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
                { effector: { type: "hand", side }, target: props.palms[side], start: "supported" },
                {
                  effector: { type: "foot", side, point: props.kind === "plank" ? "toe" : "sole" },
                  target: props.feet[side], start: "supported",
                },
              ],
            ),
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
