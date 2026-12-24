import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import type { IExerciseLoad } from "../../../internal/exercise/IExerciseLoad";
import type { exerciseClock } from "../../../internal/exercise/exerciseClock";
import type { repeatedExercise } from "../../../internal/exercise/repeatedExercise";
import { bothArms } from "../../../internal/exercise/shapes/bothArms";
import { hanging } from "../../../internal/exercise/shapes/hanging";
import { stagedExercise } from "../../../internal/exercise/stagedExercise";
import { ahead } from "../../../internal/exercise/stations/ahead";
import { aside } from "../../../internal/exercise/stations/aside";
import { entered } from "../../../internal/exercise/stations/entered";
import { onSurface } from "../../../internal/exercise/stations/onSurface";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type Contact = stagedExercise.Contact;
type Shape = IAutoMovieMotionHumanPose.IBodyShape;

/**
 * Exercises in which one leg carries most of the body.
 *
 * | Exercise | Which way lowers | The working leg |
 * | --- | --- | --- |
 * | `reverseLunge` | out | stays; the other foot steps back |
 * | `lateralLunge` | out | steps out to its own side |
 * | `walkingLunge` | out | steps ahead, and the other foot follows to it |
 * | `bulgarianSplitSquat` | out | stands ahead of a bench that bears the other foot |
 * | `stepUp` | back | goes up on a box and lifts the body there |
 * | `pistolSquat` | out | stands alone, the other leg straight ahead |
 * | `singleLegDeadlift` | out | stands alone, the other leg straight behind |
 *
 * Repetition `n` is lowest at `bottom<n>` and highest at `top<n>`.
 */
export namespace AutoMovieMotionHumanOneLeg {
  /** The count and the seconds of a set and the leg that works. */
  export interface ISet extends repeatedExercise.IRepetition {
    /** The leg that works, or works first when they alternate. */
    side: AutoMovieHumanSide;

    /**
     * A weight already in one hand, or one in each; none when absent. It hangs from the
     * arms, which keep the way of the exercise.
     */
    load?: IExerciseLoad.IOneHand | IExerciseLoad.IEachHand;
  }

  /** How a foot leaves the start position in every repetition. */
  export interface IStep {
    /**
     * Seconds of the step ahead of the lowering, or of the lift on a box, and of the step
     * that ends the repetition.
     *
     * @exclusiveMinimum 0
     */
    step: number;

    /**
     * Metres the stepping foot clears what it steps over.
     *
     * @exclusiveMinimum 0
     */
    lift: number;

    /** The other leg works in every second repetition; the same one in all when absent. */
    alternate?: boolean;
  }

  /** A set of lunges. */
  export interface ILunge extends ISet, IStep {
    /**
     * Degrees the working knee bends at the bottom; a right angle when absent.
     *
     * @minimum 0
     * @maximum 130
     */
    depth?: number;

    /**
     * The length of the step in leg lengths, a thigh and a shank each. One leg length when
     * absent, on which both knees of a lunge bend square.
     *
     * @exclusiveMinimum 0
     */
    stride?: number;
  }

  /** A set of walking lunges, whose legs always take turns. */
  export type IWalkingLunge = Omit<ILunge, "alternate">;

  /** A set of split squats with the rear foot raised. */
  export interface IBulgarianSplitSquat extends ISet {
    /**
     * The top of the bench behind the performer, as high as the lower edge of the kneecap.
     * Stage the performer with the back to it, a leg length ahead.
     */
    bench: IAutoMovieMotionFrameTargetSite;

    /** Seconds to set the rear foot on the bench. */
    enter: number;

    /** Seconds to bring it back to the floor. */
    release: number;

    /**
     * Metres the rear foot clears the edge of the bench.
     *
     * @exclusiveMinimum 0
     */
    lift: number;

    /**
     * Degrees the front knee bends at the bottom; a right angle when absent.
     *
     * @minimum 0
     * @maximum 130
     */
    depth?: number;
  }

  /** A set of step-ups. */
  export interface IStepUp extends ISet, IStep {
    /** The top of the box ahead of the performer. Its height decides how far the lead leg bends. */
    box: IAutoMovieMotionFrameTargetSite;
  }

  /** A set of squats on one leg. */
  export interface IPistolSquat extends ISet {
    /**
     * Degrees the working knee bends at the bottom; as far as a squat to a level thigh when
     * absent.
     *
     * @minimum 0
     * @maximum 150
     */
    depth?: number;
  }

  /** A set of hinges on one leg. */
  export interface ISingleLegDeadlift extends ISet {
    /**
     * Degrees the trunk tips forward at the bottom; nearly level when absent.
     *
     * @minimum 0
     * @maximum 90
     */
    pitch?: number;
  }

  /**
   * Step back, lower the rear knee toward the floor and drive up off the front foot.
   *
   * @param props The set, the front leg and the step.
   * @returns The set, decided at the last `bottom<n>`. It ends standing.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/319/reverse-lunge/
   * @see https://www.catalystathletics.com/exercise/735/Reverse-Lunge/
   */
  export function reverseLunge(props: ILunge): IAutoMovieMotionHumanPlay {
    const { depth = SQUARE, stride = 1, lift } = props;
    return lunge(
      "reverseLunge",
      props,
      {
        pitch: UPRIGHT,
        joints: {
          leftLowerLeg: { flexion: depth },
          rightLowerLeg: { flexion: depth },
        },
      },
      (at, works, rests) => [
        {
          effector: { type: "foot", side: works },
          start: at.opens,
          end: at.home,
        },
        {
          effector: { type: "foot", side: rests, point: "ball" },
          kind: "pivot",
          target: ahead(rests, -stride),
          lift,
          start: at.leave,
          end: `stepIn${at.n}`,
        },
      ],
    );
  }

  /**
   * Step to the side, sit back over that foot with the other leg straight and push off back.
   *
   * @param props The set, the leg that steps and bends, and the step.
   * @returns The set, decided at the last `bottom<n>`. It ends standing.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/50/side-lunge/
   */
  export function lateralLunge(props: ILunge): IAutoMovieMotionHumanPlay {
    const { depth = SQUARE, stride = 1, lift } = props;
    return lunge("lateralLunge", props, {
      // The hips go back over the bent leg while its shank stays upright.
      pitch: 35, joints: { leftLowerLeg: { flexion: 0 }, rightLowerLeg: { flexion: depth } },
    }, (at, works, rests) => [
      { effector: { type: "foot", side: rests }, start: at.opens, end: at.home },
      {
        effector: { type: "foot", side: works }, target: aside(works, stride), lift,
        start: at.leave, end: `stepIn${at.n}`,
      },
    ]);
  }

  /**
   * Lunge ahead, bring the rear foot up beside the front one and lunge with the other leg.
   *
   * Every repetition carries the body one step on, and none goes back.
   *
   * @param props The set, the leg that steps first and the step.
   * @returns The set, decided at the last `bottom<n>`. It ends standing.
   * @see https://www.roguefitness.com/gb/theindex/movement-library/movement-demo-walking-lunges
   * @see https://www.outsideonline.com/health/training-performance/how-to-lunge-properly
   */
  export function walkingLunge(
    props: IWalkingLunge,
  ): IAutoMovieMotionHumanPlay {
    const { side, depth = SQUARE, stride = 1, step, lift } = props;
    const worked = (n: number): AutoMovieHumanSide => working(side, true, n);
    return stagedExercise({
      name: "walkingLunge", set: props, load: props.load, lowers: "out", ends: "standing",
      rest: STOOD,
      effort: {
        posture: {
          pitch: UPRIGHT, joints: { leftLowerLeg: { flexion: depth }, rightLowerLeg: { flexion: depth } },
        },
      },
      before: [{ name: "stepOut", length: step }],
      after: [{ name: "stepIn", length: step, at: STOOD }],
      contacts: ({ first, repetitions }) => [
        ...SIDES.map((foot): Contact => ({ effector: { type: "foot", side: foot }, end: first })),
        ...repetitions.flatMap((at): Contact[] => {
          const { n } = at;
          const lead = worked(n);
          const trail = AutoMovieMotionHumanSide.other(lead);
          const until = n < repetitions.length ? { end: at.next } : {};
          return [
            { effector: { type: "foot", side: lead }, target: ahead(lead, n * stride), lift, start: at.leave, ...until },
            { effector: { type: "foot", side: trail, point: "ball" }, kind: "pivot", start: at.opens, end: `stepIn${n}` },
            { effector: { type: "foot", side: trail }, target: ahead(trail, n * stride), lift, start: at.home, ...until },
          ];
        }),
      ],
    });
  }

  /**
   * Lower over the front leg with the rear foot on a bench and drive up through that leg.
   *
   * @param props The set, the front leg and the bench.
   * @returns The set, decided at the last `bottom<n>`. It ends standing.
   * @see https://www.nasm.org/resource-center/exercise-library/bulgarian-split-squat
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC8136570/
   */
  export function bulgarianSplitSquat(
    props: IBulgarianSplitSquat,
  ): IAutoMovieMotionHumanPlay {
    const { side, bench, lift, depth = SQUARE } = props;
    const rear = AutoMovieMotionHumanSide.other(side);
    return stagedExercise({
      name: "bulgarianSplitSquat", set: props, load: props.load, lowers: "out", ends: "standing",
      rest: STOOD,
      effort: {
        posture: { pitch: UPRIGHT, joints: { [`${side}LowerLeg`]: { flexion: depth } } },
      },
      contacts: ({ first, closes }) => [
        { effector: { type: "foot", side } },
        { effector: { type: "foot", side: rear }, end: "entering" },
        {
          // @todo Waits for the support service to bear on a foot's instep. Then `instep`
          //   replaces `ball`, and the foot lies on its laces instead of standing on its toes.
          effector: { type: "foot", side: rear, point: "ball" }, kind: "pivot",
          target: onSurface(bench, rear, "away"), lift, start: first, end: closes,
        },
        { effector: { type: "foot", side: rear }, target: entered(rear), lift, start: "leaving" },
      ],
    });
  }

  /**
   * Set one foot on a box, stand up on it, and go down again with the other foot first.
   *
   * The lead leg alone lifts and lowers the body. The box decides how far it bends.
   *
   * @param props The set, the lead leg, the step and the box.
   * @returns The set, decided at the last `top<n>`. It ends standing on the floor.
   * @see https://us.humankinetics.com/blogs/excerpt/step-up
   */
  export function stepUp(props: IStepUp): IAutoMovieMotionHumanPlay {
    const { side, box, step, lift, alternate } = props;
    return stagedExercise({
      name: "stepUp", set: props, load: props.load, lowers: "back", ends: "standing",
      rest: STOOD, effort: STOOD,
      before: [{ name: "stepOut", length: step }],
      after: [{ name: "stepIn", length: step, at: STOOD }],
      contacts: ({ repetitions }) => {
        const first = repetitions[0]!;
        const lead = working(side, alternate, 1);
        // A foot stays on the floor until it goes up as the lead one or follows.
        const floor = (
          foot: AutoMovieHumanSide,
          n: number,
        ): string | undefined => {
          const at = repetitions[n - 1];
          return at === undefined ? undefined : foot === working(side, alternate, n) ? at.opens : at.leave;
        };
        return [
          { effector: { type: "foot", side: lead }, end: first.opens },
          { effector: { type: "foot", side: AutoMovieMotionHumanSide.other(lead) }, end: first.leave },
          ...repetitions.flatMap((at): Contact[] => {
            const { n } = at;
            const works = working(side, alternate, n);
            const follows = AutoMovieMotionHumanSide.other(works);
            const down = (foot: AutoMovieHumanSide, start: string): Contact => {
              const end = floor(foot, n + 1);
              return {
                effector: { type: "foot", side: foot }, target: entered(foot), lift, start,
                ...(end === undefined ? {} : { end }),
              };
            };
            return [
              { effector: { type: "foot", side: works }, target: onSurface(box, works, "toward"), lift, start: at.leave, end: `stepIn${n}` },
              { effector: { type: "foot", side: follows }, target: onSurface(box, follows, "toward"), lift, start: at.reached, end: at.turn },
              down(follows, `stepIn${n}`),
              down(works, at.home),
            ];
          }),
        ];
      },
    });
  }

  /**
   * Squat on one leg while the other stays straight ahead of the body.
   *
   * @param props The set and the leg that stands.
   * @returns The set, decided at the last `bottom<n>`. It ends standing.
   * @see https://www.sussex.ac.uk/sport/documents/9-pistol-squat.pdf
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC8876880/
   */
  export function pistolSquat(props: IPistolSquat): IAutoMovieMotionHumanPlay {
    const { depth = 125 } = props;
    // The arms reach ahead as a counterweight for the hips.
    const reach = bothArms({ flexion: 90, abduction: 0 }, 0);
    return standing(
      "pistolSquat",
      props,
      {
        pitch: 0,
        joints: {
          rightLowerLeg: { flexion: 0 },
          leftUpperLeg: { flexion: 45 },
          leftLowerLeg: { flexion: 0 },
          ...reach,
        },
      },
      {
        pitch: 35,
        joints: {
          rightLowerLeg: { flexion: depth },
          leftUpperLeg: { flexion: 110 },
          leftLowerLeg: { flexion: 0 },
          ...reach,
        },
      },
    );
  }

  /**
   * Hinge at one hip with the back flat until the trunk and the free leg lie in one line.
   *
   * @param props The set and the leg that stands.
   * @returns The set, decided at the last `bottom<n>`. It ends standing.
   * @see https://barbend.com/single-leg-romanian-deadlift/
   */
  export function singleLegDeadlift(
    props: ISingleLegDeadlift,
  ): IAutoMovieMotionHumanPlay {
    const { pitch = 80 } = props;
    const flat = { spine: { flexion: 0 }, chest: { flexion: 0 } };
    return standing("singleLegDeadlift", props, {
      pitch: 0,
      joints: {
        ...flat, ...hanging(0), rightLowerLeg: { flexion: SOFT },
        // Bent a little more than the standing knee, so that the foot clears the floor.
        leftUpperLeg: { flexion: 0 }, leftLowerLeg: { flexion: 2 * SOFT },
      },
    }, {
      pitch,
      joints: {
        ...flat, ...hanging(pitch), rightLowerLeg: { flexion: SOFT },
        leftUpperLeg: { flexion: 0 }, leftLowerLeg: { flexion: 0 },
      },
    });
  }

  /** Step out of the stand and back into it in every repetition, over the right leg as stated. */
  function lunge(
    name: string,
    props: ILunge,
    bottom: Shape,
    apart: (
      at: exerciseClock.IRepetition,
      works: AutoMovieHumanSide,
      rests: AutoMovieHumanSide,
    ) => readonly Contact[],
  ): IAutoMovieMotionHumanPlay {
    const { side, step, lift, alternate } = props;
    return stagedExercise({
      name, set: props, load: props.load, lowers: "out", ends: "standing",
      rest: STOOD,
      effort: (n) => ({ posture: bottom, ...(working(side, alternate, n) === "left" ? { mirrored: true } : {}) }),
      before: [{ name: "stepOut", length: step }],
      after: [{ name: "stepIn", length: step, at: STOOD }],
      contacts: ({ first, repetitions }) => [
        ...SIDES.map((foot): Contact => ({ effector: { type: "foot", side: foot }, end: first })),
        ...repetitions.flatMap((at): Contact[] => {
          const works = working(side, alternate, at.n);
          return [
            ...apart(at, works, AutoMovieMotionHumanSide.other(works)),
            ...SIDES.map((foot): Contact => ({
              effector: { type: "foot", side: foot }, lift, start: at.home,
              ...(at.n < repetitions.length ? { end: at.next } : {}),
            })),
          ];
        }),
      ],
    });
  }

  /** Stand on one leg through the whole set, over the right leg as stated. */
  function standing(
    name: string,
    props: ISet,
    rest: Shape,
    bottom: Shape,
  ): IAutoMovieMotionHumanPlay {
    const { side } = props;
    const free = AutoMovieMotionHumanSide.other(side);
    const mirror = side === "left" ? { mirrored: true } : {};
    return stagedExercise({
      name, set: props, load: props.load, lowers: "out", ends: "standing",
      rest: { posture: rest, ...mirror }, effort: { posture: bottom, ...mirror },
      contacts: () => [
        { effector: { type: "foot", side } },
        // The free foot leaves the floor on the way into the set and comes back on the way out.
        ...(props.enter === undefined ? [] : [{ effector: { type: "foot" as const, side: free }, end: "entering" }]),
        ...(props.release === undefined ? [] : [{ effector: { type: "foot" as const, side: free }, start: "end" }]),
      ],
    });
  }

  /** The leg that works in repetition `n`. */
  function working(
    side: AutoMovieHumanSide,
    alternate: boolean | undefined,
    n: number,
  ): AutoMovieHumanSide {
    return alternate && n % 2 === 0
      ? AutoMovieMotionHumanSide.other(side)
      : side;
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** The entered stand, or the body as near to it as the feet allow. */
const STOOD: stagedExercise.IPosition = { posture: "entered" };

/** A knee's right angle. */
const SQUARE = 90;

/** The lean of a trunk that stays upright over a long step, degrees. */
const UPRIGHT = 10;

/** The slight bend of a knee that stands through a hinge, degrees. */
const SOFT = 10;
