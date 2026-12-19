import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanConditioning,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGymMachine,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionTarget,
  IAutoMovieMotionTargetProp,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IMatRow } from "../../../internal/exercise-floor/IMatRow";
import { MAT_POSES } from "../../../internal/exercise-floor/MAT_POSES";
import { MAT_PUSH_UP_ROWS } from "../../../internal/exercise-floor/MAT_PUSH_UP_ROWS";
import { MAT_ROWS } from "../../../internal/exercise-floor/MAT_ROWS";
import type { MatFamily } from "../../../internal/exercise-floor/MatFamily";
import { burpee as jumpFromPlank } from "../../../internal/exercise-floor/burpee";
import { hipThrust as thrustHips } from "../../../internal/exercise-floor/hipThrust";
import { matStances } from "../../../internal/exercise-floor/matStances";
import { performLayered } from "../../../internal/layered-action/performLayered";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanTerrain } from "../../locomotion/terrain/AutoMovieMotionHumanTerrain";

/**
 * Floor exercises on a mat, each an ordered set of supported stances
 * ({@link AutoMovieMotionHumanTerrain.support}).
 *
 * Every exercise rests in one support: the straight-arm front support on palms
 * and toes, lying on the back with the knees bent, the leaning seat, or hands
 * and knees. From standing the body crouches onto its palms (`palms`) and steps
 * back into the front support (`stepBack`, `plank`), sits (`seated`) and lies
 * back (`lying`) or leans with the hands free (`sat`), or kneels (`kneeled`). A
 * body that enters resting in the exercise's own support starts there. Unless
 * `stay` is set it comes up (`crouched`) and stands at `stood`. A move takes a
 * second unless stated otherwise (provisional).
 */
export namespace AutoMovieMotionHumanMat {
  /**
   * Plant both palms, kick to a long plank, lower to the chest, press and jump.
   *
   * @param context The standing entry with foot and palm stations and the
   *   authored seconds.
   * @returns The burpees, decided at the last `landed<n>`.
   * @see https://www.crossfit.com/essentials/the-burpee
   * @mechanics delegated
   */
  export function burpee(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConditioning.IBurpee>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return jumpFromPlank(context);
  }

  /**
   * Lie onto a bench with a held bar, take its second grip, lower and press.
   *
   * The back bears on the bench and both feet keep their places. The bar's shaft
   * rests on the chest through each pause.
   *
   * @param context The standing lifter, bench, bar and authored bar poses.
   * @returns The presses, decided at `locked`.
   * @see https://www.powerlifting.sport/about-ipf/disciplines
   * @mechanics delegated
   */
  export function benchPress(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymMachine.IBenchPress>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const {
      count,
      on,
      prop,
      lead,
      supportGrip,
      frame,
      chest,
      lockout,
      enter,
      lower,
      hold,
      press,
    }: IAutoMovieMotionHumanGymMachine.IBenchPress = context.params;
    const reps: readonly number[] = Array.from(
      { length: count },
      (_, index) => index + 1,
    );
    const rested: Pick<IAutoMovieMotionHumanCustody.IKey, "against" | "pose"> = {
      pose: chest,
      against: { site: supportGrip, target: { type: "site", site: "sternum" } },
    };
    return performLayered<string>(context, {
      decisive: "locked",
      timing: {
        phases: [
          { name: "prepare", length: enter, fixed: true },
          ...reps.flatMap((n) => [
            { name: `lower${n}`, length: lower, fixed: true },
            { name: `chest${n}`, length: hold, fixed: true },
            { name: `press${n}`, length: press, fixed: true },
          ]),
          { name: "locked", length: 0, fixed: true },
        ],
      },
      body: [
          AutoMovieMotionHumanBase.support<string>({
            contacts: [
              ...(["left", "right"] as const).map(
                (side): IAutoMovieMotionHumanBase.ISupportContact<string> => ({
                  effector: { type: "foot", side, point: "sole" },
                }),
              ),
              {
                effector: { type: "back" },
                target: {
                  type: "site",
                  entity: on.subject,
                  site: on.point ?? "surface",
                },
                start: "lower1",
              },
            ],
            keys: [
              { time: "lower1", posture: BENCH_LYING },
              { time: "end", posture: BENCH_LYING },
            ],
            balance: "free",
            ends: "lying",
          }),
      ],
      limbs: [
          AutoMovieMotionHumanCustody.move<string>({
            prop,
            frame,
            lead,
            path: [
              { time: "lower1", pose: lockout },
              ...reps.flatMap((n): IAutoMovieMotionHumanCustody.IKey<string>[] => [
                { time: `chest${n}`, ...rested },
                { time: `press${n}`, ...rested },
                { time: n === count ? "locked" : `lower${n + 1}`, pose: lockout },
              ]),
            ],
            turnsAbout: supportGrip,
            recourse: [],
            support: {
              side: AutoMovieMotionHumanDominance.other(lead),
              site: supportGrip,
              freedom: { type: "fixed" },
              start: "lower1",
            },
          }),
      ],
    });
  }

  /** A set of repetitions. */
  export interface ISet {
    /**
     * Positive whole repetitions.
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /**
     * Seconds each repetition's top is held still, at least zero; none when absent.
     *
     * @minimum 0
     */
    hold?: number;

    /** Stay in the exercise's support at the end; come up and stand when absent. */
    stay?: boolean;
  }

  /** A supported hip thrust set at a bench. */
  export interface IHipThrust extends Pick<ISet, "count" | "hold"> {
    /** The level bench edge that bears the upper back. */
    on: IAutoMovieMotionTargetProp;
    /** Seconds to lower from standing into the ready position. */
    enter: number;
    /** Seconds of the hip extension in each repetition. */
    rise: number;
    /** Seconds of the hip flexion in each repetition. */
    lower: number;
    /** Seconds to return to standing. */
    recover: number;
    /** The angle of the lowered trunk above horizontal, in degrees. */
    loweredAngle: number;
  }

  /**
   * Lower onto a bench edge, drive the hips up with both feet planted, and
   * stand after the last repetition.
   *
   * The upper back bears at the same point throughout the set. Each `thrust<i>`
   * opens the hips and each `lower<i>` returns to the authored trunk angle.
   *
   * @param context The standing performer, bench edge and authored seconds.
   * @returns The set, decided at the last `thrust<i>`.
   * @mechanics delegated
   */
  export function hipThrust(
    context: IAutoMovieMotionHumanActionContext<IHipThrust>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return thrustHips(context);
  }

  /**
   * The push-up's variant: `standard`, the hands under the shoulders; `wide`,
   * the hands set wide; `pike`, the hips raised to a right angle so the head
   * lowers between the hands; `incline`, the palms on a raised surface ahead;
   * `decline`, the toes on a raised surface behind.
   */
  export type PushUpVariant = "standard" | "wide" | "pike" | "incline" | "decline";

  /** A set of push-ups. */
  export interface IPushUp {
    /**
     * Positive whole repetitions.
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /** The variant; `standard` when absent. */
    variant?: PushUpVariant;

    /**
     * The raised surface an `incline` set's palms or a `decline` set's toes
     * bear on, such as a bench's top. Only those two variants read it, and both
     * need it.
     */
    on?: IAutoMovieMotionTarget;

    /**
     * Stay in the push-up's support at the end, for a plank or another set to
     * follow; step in and stand when absent.
     */
    stay?: boolean;
  }

  /** A held straight-arm side plank. */
  export interface ISidePlank {
    /** Seconds held still on the one arm, greater than zero. */
    hold: number;

    /** The hand that bears, and the foot that steps first; the dominant hand's side when absent. */
    side?: AutoMovieHumanSide;

    /** Stay in the front support at the end; step in and stand when absent. */
    stay?: boolean;
  }

  /** One round of the sun salutation. */
  export interface ISunSalutation {
    /**
     * Seconds the downward dog is held still, at least zero; none when absent.
     *
     * @minimum 0
     */
    hold?: number;

    /** Stay in the downward dog at the end; step in and stand when absent. */
    stay?: boolean;
  }

  /** A held straight-arm plank. */
  export interface IPlank {
    /** Seconds held still, greater than zero. */
    hold: number;

    /** Stay in the front support at the end; step in and stand when absent. */
    stay?: boolean;
  }

  /**
   * Do a set of push-ups in one of their variants.
   *
   * Each repetition lowers the chest to `bottom<i>` and presses back to
   * `top<i>`, one-based. The `wide` elbows flare to 55° at the bottom (after the
   * wide base of Cogley et al. 2005). The `pike` set first raises the hips at
   * `piked` and returns to the front support at `rested`. An `incline` set
   * bends onto its palms on `on` and ends stepping in under them (`upright`). A
   * `decline` set takes the front support on the floor (`floorPlank`) and lifts
   * the feet one by one onto `on` (`footUp`, `plank`). The angles are
   * provisional, after ACSM's Guidelines, 11th ed.
   *
   * @param context The standing or floor entry and the set.
   * @returns The set.
   * @mechanics delegated
   */
  export function pushUp(
    context: IAutoMovieMotionHumanActionContext<IPushUp>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { variant = "standard", on, ...params }: IPushUp = context.params;
    return set(context, MAT_ROWS[MAT_PUSH_UP_ROWS[variant]], params, on);
  }

  /**
   * Hold a straight-arm side plank on one hand.
   *
   * From the front support the body turns a quarter onto the bearing arm at
   * `sided` with the feet stacked, holds still until `held`, and comes back down
   * onto both palms at `plank`.
   *
   * @param context The standing or floor entry and the hold.
   * @returns The side plank.
   * @mechanics delegated
   */
  export function sidePlank(
    context: IAutoMovieMotionHumanActionContext<ISidePlank>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { side, hold, stay }: ISidePlank = context.params;
    return planned(context, {
      family: "front",
      work: (bearing) => matStances.side(bearing, hold),
      stay,
      lead: side ?? { type: "dominant", limb: "hand" },
    });
  }

  /**
   * Hold a straight-arm plank on the floor.
   *
   * The body goes into the front support, then holds it still until `held`.
   *
   * @param context The standing or floor entry and the hold.
   * @returns The plank.
   * @mechanics delegated
   */
  export function plank(
    context: IAutoMovieMotionHumanActionContext<IPlank>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { hold, stay }: IPlank = context.params;
    return planned(context, {
      family: "front",
      work: () => matStances.still("front", hold),
      stay,
      lead: STEP,
    });
  }

  /**
   * Do mountain climbers in the front support.
   *
   * Each repetition drives the left knee toward the chest at `left<i>`, back
   * at `leftBack<i>`, then the right at `right<i>` and `rightBack<i>`, 0.4 s
   * each.
   *
   * @param context The standing or floor entry and the set.
   * @returns The set.
   * @mechanics delegated
   */
  export function mountainClimber(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return set(context, MAT_ROWS.mountainClimber, context.params);
  }

  /**
   * Do crunches lying on the back, knees bent.
   *
   * Each repetition curls the shoulders off the floor at `curl<i>` and lays
   * them back at `lower<i>`.
   *
   * @param context The standing or floor entry and the set.
   * @returns The set.
   * @mechanics delegated
   */
  export function crunch(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return set(context, MAT_ROWS.crunch, context.params);
  }

  /**
   * Do sit-ups lying on the back, knees bent.
   *
   * Each repetition brings the trunk up toward the knees at `up<i>` and lays
   * it back at `down<i>`, 1.2 s each.
   *
   * @param context The standing or floor entry and the set.
   * @returns The set.
   * @mechanics delegated
   */
  export function sitUp(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return set(context, MAT_ROWS.sitUp, context.params);
  }

  /**
   * Do bicycle crunches lying on the back.
   *
   * The shoulders curl and the feet leave the floor; each repetition turns
   * the trunk toward the left knee drawn in at `left<i>` and the right at
   * `right<i>`, and the body lies back with the soles down at `rested`.
   *
   * @param context The standing or floor entry and the set.
   * @returns The set.
   * @mechanics delegated
   */
  export function bicycleCrunch(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return set(context, MAT_ROWS.bicycleCrunch, context.params);
  }

  /**
   * Raise the straight legs lying on the back.
   *
   * Each repetition raises the legs square to the floor at `raise<i>` and
   * lowers them straight at `lower<i>`, 1.2 s each; the knees bend back to
   * the soles at `rested`.
   *
   * @param context The standing or floor entry and the set.
   * @returns The set.
   * @mechanics delegated
   */
  export function lyingLegRaise(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return set(context, MAT_ROWS.lyingLegRaise, context.params);
  }

  /**
   * Bridge the hips lying on the back, knees bent.
   *
   * Each repetition lifts the hips in line with the thighs at `bridge<i>` and
   * lowers them at `lower<i>`.
   *
   * @param context The standing or floor entry and the set.
   * @returns The set.
   * @mechanics delegated
   */
  export function gluteBridge(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return set(context, MAT_ROWS.gluteBridge, context.params);
  }

  /**
   * Turn side to side in the leaning seat.
   *
   * Each repetition turns the trunk and the clasped hands to the left at
   * `left<i>` and to the right at `right<i>`, 0.6 s each, and the trunk faces
   * ahead again at `rested`.
   *
   * @param context The standing or floor entry and the set.
   * @returns The set.
   * @mechanics delegated
   */
  export function russianTwist(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return set(context, MAT_ROWS.russianTwist, context.params);
  }

  /**
   * Reach an arm and the other leg out on hands and knees.
   *
   * Each repetition reaches the right arm ahead and the left leg back at
   * `reachRight<i>`, returns at `returnRight<i>`, then the other pair at
   * `reachLeft<i>` and `returnLeft<i>`, 1.2 s each.
   *
   * @param context The standing or floor entry and the set.
   * @returns The set.
   * @mechanics delegated
   */
  export function birdDog(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return set(context, MAT_ROWS.birdDog, context.params);
  }

  /**
   * Flow through one round of the sun salutation (K. Pattabhi Jois, Yoga
   * Mala, 1999, Surya Namaskara A).
   *
   * From standing the arms rise overhead at `raised`, and the body folds over
   * straight legs onto the palms (`palms`) and steps back into the front support
   * (`stepBack`, `plank`). It lowers at `lowered`, lifts the chest at `upward`,
   * raises the hips into the downward dog at `downward` and holds it to
   * `downwardHeld`. Unless `stay` is set the feet step in (`stepIn`, `folded`)
   * and the body rises with the arms overhead (`reached`) and stands (`stood`).
   * Entered in the front support, it starts lowering. The raised arms, the fold
   * and the upward dog go to the ends of the performer's own ranges (Iyengar,
   * Light on Yoga, 1966).
   *
   * @param context The standing or floor entry and the round.
   * @returns The round.
   * @mechanics delegated
   */
  export function sunSalutation(
    context: IAutoMovieMotionHumanActionContext<ISunSalutation>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { hold = 0, stay = false }: ISunSalutation = context.params;
    return AutoMovieMotionHumanTerrain.support({
      ...context,
      params: {
        sided: {
          by: STEP,
          left: matStances.salute(hold, stay, "left"),
          right: matStances.salute(hold, stay, "right"),
        },
      },
    });
  }

  /** Repeat a row between its opening and its rest. */
  function set(
    context: IAutoMovieMotionHumanActionContext,
    row: IMatRow,
    { count, hold = 0, stay }: ISet,
    on?: IAutoMovieMotionTarget,
  ): ReturnType<typeof AutoMovieMotionHumanTerrain.support> {
    return planned(context, {
      family: row.family,
      work: () => [
        ...(row.open === undefined ? [] : [matStances.once(row.open)]),
        ...matStances.repeat(count, row.cycle, hold),
        ...(row.close === true
          ? [{ ...matStances.rest(row.family), duration: 1, event: "rested" }]
          : []),
      ],
      stay,
      on,
      lead: STEP,
    });
  }

  /** An exercise between the way into its support and the way out. */
  interface IPlanned {
    /** The support it rests in. */
    family: MatFamily;

    /** The exercise's own stances, by the side that leads. */
    work: (lead: AutoMovieHumanSide) => readonly IAutoMovieMotionHumanSupport.IStance[];

    /** Stay in the support at the end. */
    stay?: boolean;

    /** The raised surface it bears on. */
    on?: IAutoMovieMotionTarget;

    /** The foot that steps first on the way in and out, or what decides it. */
    lead: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule;
  }

  /** Enter the support, do the work and stand unless the body stays. */
  function planned(
    context: IAutoMovieMotionHumanActionContext,
    { family, work, stay = false, on, lead }: IPlanned,
  ): ReturnType<typeof AutoMovieMotionHumanTerrain.support> {
    const stances = (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.ISupportStances => ({
      enter: matStances.enter(family, side),
      stances: [...work(side), ...(stay ? [] : matStances.leave(family, side))],
      on,
    });
    return AutoMovieMotionHumanTerrain.support({
      ...context,
      params:
        typeof lead === "string"
          ? stances(lead)
          : { sided: { by: lead, left: stances("left"), right: stances("right") } },
    });
  }
}

/** The foot that steps first into and out of a support on both feet. */
const STEP: IAutoMovieMotionHumanSideRule = { type: "dominant", limb: "foot" };

const BENCH_LYING: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: -90,
  roll: 0,
  yaw: 0,
  lift: 0,
  joints: {
    ...MAT_POSES.hook.joints,
    spine: [0, 0, 0],
    chest: [0, 0, 0],
    leftUpperLeg: [5, 10, 0],
    rightUpperLeg: [5, 10, 0],
    leftLowerLeg: [115, 0, 0],
    rightLowerLeg: [115, 0, 0],
  },
};
