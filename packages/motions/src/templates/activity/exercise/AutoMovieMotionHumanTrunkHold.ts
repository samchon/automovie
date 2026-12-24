import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import type { repeatedExercise } from "../../../internal/exercise/repeatedExercise";
import { bothArms } from "../../../internal/exercise/shapes/bothArms";
import { bothKnees } from "../../../internal/exercise/shapes/bothKnees";
import { overhead } from "../../../internal/exercise/shapes/overhead";
import { rangeShare } from "../../../internal/exercise/shapes/rangeShare";
import { stagedExercise } from "../../../internal/exercise/stagedExercise";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type Contact = stagedExercise.Contact;
type Shape = IAutoMovieMotionHumanPose.IBodyShape;

/**
 * Floor exercises that keep the trunk still against the limbs or the body's own weight.
 *
 * | Exercise | Entered | What moves |
 * | --- | --- | --- |
 * | `forearmPlank` | lying on the front | nothing between the lift and the way down |
 * | `hollowHold` | lying on the back | nothing between the lift and the way down |
 * | `deadBug` | lying on the back | an arm and the opposite leg go down and come back |
 * | `superman` | lying on the front | both arms and both legs rise and go down again |
 * | `benchDip` | seated on a bench | the hips go down before the bench and come up |
 */
export namespace AutoMovieMotionHumanTrunkHold {
  /** One held position. */
  export interface IHold {
    /**
     * Seconds to take the position.
     *
     * @exclusiveMinimum 0
     */
    enter: number;

    /**
     * Seconds in it.
     *
     * @exclusiveMinimum 0
     */
    hold: number;

    /**
     * Seconds back to the entered position. The body stays held when absent.
     *
     * @exclusiveMinimum 0
     */
    release?: number;

    /** The quality of the hold; none when absent. */
    manner?: IAutoMovieMotionManner;
  }

  /** A set in which one arm and the opposite leg take turns with the other two. */
  export interface IDeadBug extends repeatedExercise.IRepetition {
    /** The arm that goes down first; the other leg goes with it. */
    side: AutoMovieHumanSide;
  }

  /** A set of dips before a bench. */
  export interface IBenchDip extends repeatedExercise.IRepetition {
    /** The front edge of the bench the performer sits on, facing the way they sit. */
    bench: IAutoMovieMotionFrameTargetSite;

    /** Seconds to plant the hands and move the hips off the bench. */
    enter: number;

    /** Seconds to sit back on it. */
    release: number;

    /**
     * Degrees the elbows bend at the bottom; a right angle when absent.
     *
     * @minimum 0
     * @maximum 130
     */
    depth?: number;

    /**
     * How far ahead of the bench the heels stand, in leg lengths of a thigh and a shank.
     * 0.8 when absent, with the legs nearly straight. A shorter way bends the knees and
     * takes weight off the arms.
     *
     * @exclusiveMinimum 0
     */
    legs?: number;
  }

  /**
   * Hold the straight body off the floor on both forearms and the toes.
   *
   * @param props The seconds of the lift, of the hold and of the way down.
   * @returns The hold, decided at `held`.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/32/front-plank/
   */
  export function forearmPlank(props: IHold): IAutoMovieMotionHumanPlay {
    const { release } = props;
    const down = release === undefined ? {} : { end: "leaving" };
    return held("forearmPlank", props, {
      // The forearms lie flat, so the shoulders are an upper arm above the toes.
      pitch: 80,
      joints: {
        ...FLAT, ...bothArms({ flexion: 80, abduction: 0 }, 90), ...straightLegs(0),
      },
    }, [
      { effector: { type: "chest" }, end: "entering" },
      ...SIDES.flatMap((side): Contact[] => [
        // @todo Waits for the support service to bear on a forearm. Then `forearm` replaces
        //   `hand`, and the elbow and not only the palm keeps its place under the shoulder.
        { effector: { type: "hand", side }, start: "entering", ...down },
        { effector: { type: "foot", side, point: "toe" }, start: "entering", ...down },
      ]),
      ...(release === undefined ? [] : [{ effector: { type: "chest" as const }, start: "leaving" }]),
    ], release === undefined ? "leaning" : "lying");
  }

  /**
   * Hold the arms, the shoulders and the straight legs off the floor over a flat lower back.
   *
   * @param props The seconds of the lift, of the hold and of the way down.
   * @returns The hold, decided at `held`. It ends lying.
   * @see https://catalystathletics.com/exercise/712/Hollow-Hold
   */
  export function hollowHold(props: IHold): IAutoMovieMotionHumanPlay {
    return held("hollowHold", props, {
      pitch: -90,
      joints: {
        // The trunk curls just far enough to bring the shoulder blades up.
        spine: { flexion: rangeShare(0.3) }, chest: { flexion: rangeShare(0.5) },
        ...overhead(0), ...straightLegs(20),
      },
    }, BACK, "lying");
  }

  /**
   * Lower one straight arm behind the head and the opposite leg, bring them back and change.
   *
   * Knees and hips start square with the arms straight up. The hand and the heel stop just
   * short of the floor, and the back stays on it.
   *
   * @param props The set and the arm that goes first. Each repetition is one side.
   * @returns The set, decided at the last `bottom<n>`. It ends lying.
   * @see https://www.nasm.org/resource-center/exercise-library/dead-bug
   */
  export function deadBug(props: IDeadBug): IAutoMovieMotionHumanPlay {
    const { side } = props;
    const table: Shape = {
      pitch: -90,
      joints: {
        ...FLAT,
        ...bothArms({ flexion: 90, abduction: 0 }, 0),
        ...bothKnees(90),
        leftUpperLeg: { flexion: 90 },
        rightUpperLeg: { flexion: 90 },
      },
    };
    const reached: Shape = {
      pitch: -90,
      joints: {
        ...table.joints,
        rightUpperArm: { flexion: SHORT_OF_FLOOR.arm, abduction: 0 },
        leftUpperLeg: { flexion: SHORT_OF_FLOOR.leg },
        leftLowerLeg: { flexion: 0 },
      },
    };
    return stagedExercise({
      name: "deadBug",
      set: props,
      lowers: "out",
      ends: "lying",
      rest: { posture: table },
      effort: (n) => ({
        posture: reached,
        ...((n % 2 === 0 ? AutoMovieMotionHumanSide.other(side) : side) === "left" ? { mirrored: true } : {}),
      }),
      contacts: () => BACK,
    });
  }

  /**
   * Raise both straight arms and both straight legs off the floor together.
   *
   * @param props The set. `pause` is the time they stay up.
   * @returns The set, decided at the last `top<n>`. It ends lying.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/9/supermans/
   */
  export function superman(
    props: repeatedExercise.IRepetition,
  ): IAutoMovieMotionHumanPlay {
    return stagedExercise({
      name: "superman", set: props, lowers: "back", ends: "lying",
      rest: { posture: { pitch: 90, joints: { ...FLAT, ...overhead(0), ...straightLegs(0) } } },
      effort: {
        posture: {
          pitch: 90,
          joints: {
            // The trunk stays as it lies: the lift comes from the hips and the shoulders.
            ...FLAT, ...straightLegs(-8),
            ...bothArms({ flexion: rangeShare(1), abduction: 0, twist: rangeShare(-0.7) }, 0),
          },
        },
      },
      contacts: () => [{ effector: { type: "chest" } }],
      balance: "free",
    });
  }

  /**
   * Lower the hips before a bench on both hands until the elbows are square, and press up.
   *
   * @param props The set, the edge of the bench and the place of the heels.
   * @returns The set, decided at the last `bottom<n>`. It ends seated.
   * @see https://www.nasm.org/resource-center/exercise-library/bench-dips
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC9603242/
   */
  export function benchDip(props: IBenchDip): IAutoMovieMotionHumanPlay {
    const { bench, depth = 90, legs = 0.8 } = props;
    const window = { start: "entering", end: "leaving" } as const;
    return stagedExercise({
      name: "benchDip", set: props, lowers: "out", ends: "seated",
      rest: { posture: { pitch: 0, joints: { ...FLAT, ...elbows(0) } } },
      // The trunk hardly leans: the depth comes from the shoulders, which reach far back.
      effort: { posture: { pitch: 0, joints: { ...FLAT, ...elbows(depth) } } },
      contacts: () => [
        { effector: { type: "pelvis", point: "seat" }, end: window.start },
        ...SIDES.flatMap((side): Contact[] => {
          const out: number = side === "left" ? 1 : -1;
          return [
            {
              effector: { type: "hand", side }, ...window,
              target: { type: "proportional", of: bench, axes: "heading", x: { shares: { shoulderHalfWidth: out } } },
            },
            {
              effector: { type: "foot", side, point: "heel" }, start: window.start, lift: HEEL_LIFT,
              target: {
                type: "proportional", of: bench, axes: "heading",
                x: { shares: { hipHalfWidth: out } },
                y: { from: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" } },
                z: { shares: { thigh: legs, shank: legs } },
              },
            },
          ];
        }),
        { effector: { type: "pelvis", point: "seat" }, target: bench, start: window.end },
      ],
      balance: "free",
    });
  }

  /** Take one position, stay in it and go back. */
  function held(
    name: string, props: IHold, posture: Shape, contacts: readonly Contact[], ends: "leaning" | "lying",
  ): IAutoMovieMotionHumanPlay {
    const { enter, hold, release, manner } = props;
    const half = (of: number) => ({ type: "part", of, share: 0.5 }) as const;
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "stance", operation: "support" },
        parts: [], policy: { decisive: "held", interrupts: {} },
      },
      binding: {
        timing: {
          phases: [
            { name: "prepare", length: half(enter), event: false },
            { name: "entering", length: half(enter), event: false },
            { name: "held", length: hold, still: true },
            ...(release === undefined ? [] : [
              { name: "release", length: half(release) }, { name: "leaving", length: half(release), event: false },
            ]),
          ],
          names: { start: "enter", end: "relax" },
          ...(manner === undefined ? {} : { manner }),
        },
        operands: {
          stance: AutoMovieMotionHumanBase.supportOnClock<string>({
            contacts,
            keys: [
              { time: "start", posture: "entered", stop: true },
              { time: "held", posture, stop: true },
              { time: release === undefined ? "end" : "release", posture, stop: true },
              ...(release === undefined ? [] : [{ time: "end", posture: "entered" as const, stop: true }]),
            ],
            balance: "static", ends,
          }),
        },
      },
    };
  }

  function straightLegs(flexion: number): Shape["joints"] {
    return {
      ...bothKnees(0),
      leftUpperLeg: { flexion },
      rightUpperLeg: { flexion },
    };
  }

  function elbows(flexion: number): Shape["joints"] {
    return { leftLowerArm: { flexion }, rightLowerArm: { flexion } };
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** The trunk in its own rest, neither bent nor arched. */
const FLAT: Shape["joints"] = { spine: { flexion: 0 }, chest: { flexion: 0 } };

/** The pelvis and the lower back lie on the floor. */
const BACK: readonly Contact[] = [
  { effector: { type: "pelvis", point: "seat" } },
  { effector: { type: "back" } },
];

/** An arm and a leg that stop just short of the floor beside a trunk that lies on it. */
const SHORT_OF_FLOOR = { arm: 165, leg: 10 } as const;

/** Metres the heels clear the floor on their way ahead. */
const HEEL_LIFT = 0.04;
