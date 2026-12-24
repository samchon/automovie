import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import type { IExerciseLoad } from "../../../internal/exercise/IExerciseLoad";
import { CHEST } from "../../../internal/exercise/places/CHEST";
import type { repeatedExercise } from "../../../internal/exercise/repeatedExercise";
import { bothArms } from "../../../internal/exercise/shapes/bothArms";
import { turned } from "../../../internal/exercise/shapes/turned";
import { stagedExercise } from "../../../internal/exercise/stagedExercise";
import { entered } from "../../../internal/exercise/stations/entered";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type Contact = stagedExercise.Contact;
type Shape = IAutoMovieMotionHumanPose.IBodyShape;

/**
 * Sets with free weights on a bench.
 *
 * | Exercise | The body | What moves |
 * | --- | --- | --- |
 * | `inclinePress` | leans back on a raised pad | the weight from the upper chest to straight arms |
 * | `dumbbellPress` | lies on a level pad | a weight in each hand beside the chest to straight arms |
 * | `chestFly` | lies on its back | nearly straight arms open to the sides and close |
 * | `pullover` | lies on its back | nearly straight arms go back beside the head and return |
 * | `lyingTricepsExtension` | lies on its back | the forearms alone, over upright upper arms |
 * | `supportedRow` | bent over with one hand and one knee on the pad | one weight to the side of the trunk |
 *
 * For the sets on the back the performer sits on the end of the pad with the weight in hand,
 * lies back over `enter` and sits up over `release`. Without them the performer already lies
 * there and stays.
 */
export namespace AutoMovieMotionHumanBench {
  /** A set at a bench. */
  export interface ISet extends repeatedExercise.IRepetition {
    /**
     * The pad: `surface` of a bench, +Y out of it. The performer lies along it with the head
     * at its -Z end, or leans on it.
     */
    on: IAutoMovieMotionFrameTargetSite;

    /** The weight the performer already holds; empty hands when absent. */
    load?: IExerciseLoad;

    /**
     * The share of the whole way that the arms move. The whole way when absent.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    range?: number;
  }

  /** A set on a pad that may slope. */
  export interface ISloped extends ISet {
    /**
     * Degrees the pad is raised at the head end, the slope the trunk lies at. The bench's own
     * joint raises the pad.
     *
     * @minimum 0
     * @maximum 85
     */
    incline?: number;
  }

  /** A set of rows with one arm. */
  export interface ISupportedRow extends ISet {
    /**
     * The arm that rows. The pad runs ahead of the performer on the other side, whose hand
     * and knee go on it a trunk's length apart about its middle.
     */
    side: AutoMovieHumanSide;

    /**
     * Metres the knee clears the edge of the pad on its way up and down.
     *
     * @exclusiveMinimum 0
     */
    lift: number;
  }

  /**
   * Press the weight from the upper chest to straight arms on a raised pad.
   *
   * @param props The set and the slope of the pad; 45 degrees when absent.
   * @returns The set, decided at the last `bottom<n>`. It ends seated after a `release`.
   * @see https://www.nasm.org/resource-center/exercise-library/incline-barbell-bench-press
   */
  export function inclinePress(props: ISloped): IAutoMovieMotionHumanPlay {
    // Halfway from the breastbone to the throat.
    return pressed("inclinePress", props, props.incline ?? 45, {
      type: "between",
      a: { type: "site", site: "sternum" },
      b: { type: "site", site: "throat" },
    });
  }

  /**
   * Press a weight in each hand from beside the middle of the chest to straight arms.
   *
   * @param props The set and the slope of the pad; level when absent.
   * @returns The set, decided at the last `bottom<n>`. It ends seated after a `release`.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/19/chest-press/
   */
  export function dumbbellPress(props: ISloped): IAutoMovieMotionHumanPlay {
    return pressed("dumbbellPress", props, props.incline ?? 0, {
      type: "site",
      site: "sternum",
    });
  }

  /**
   * Open nearly straight arms to the sides until they are level with the chest and close them.
   *
   * @param props The set and the slope of the pad; level when absent.
   * @returns The set, decided at the last `bottom<n>`. It ends seated after a `release`.
   * @see https://www.healthline.com/health/exercise-fitness/dumbbell-chest-fly
   */
  export function chestFly(props: ISloped): IAutoMovieMotionHumanPlay {
    const { incline = 0, range = 1 } = props;
    return lying("chestFly", props, incline, {
      // The palms face one another over the chest.
      rest: { ...bothArms({ flexion: 90 + incline, abduction: 0 }, SOFT) },
      // The arms open in the plane of the trunk with the palms up.
      effort: {
        ...bothArms({ flexion: toward(90 + incline, 0, range), abduction: 90 * range }, SOFT), ...turned(0.8 * range, SOFT),
      },
    });
  }

  /**
   * Take the weight back from over the chest until the arms are in line with the trunk, and
   * bring it over the chest again.
   *
   * A weight with a grip for each hand is held with both; a pair rides the two hands.
   *
   * @param props The set.
   * @returns The set, decided at the last `bottom<n>`. It ends seated after a `release`.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/37/lying-pullovers
   */
  export function pullover(props: ISet): IAutoMovieMotionHumanPlay {
    const { range = 1 } = props;
    const arms = (flexion: number): Shape["joints"] =>
      ({
        ...bothArms({ flexion, abduction: 0 }, SOFT),
        ...turned(PALMS_TO_FEET, SOFT),
      });
    return lying("pullover", props, 0, {
      rest: arms(90),
      effort: arms(toward(90, 180, range)),
    });
  }

  /**
   * Bend the elbows until the weight is just over the forehead, with upright upper arms, and
   * straighten them.
   *
   * @param props The set.
   * @returns The set, decided at the last `bottom<n>`. It ends seated after a `release`.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/36/lying-barbell-triceps-extensions
   */
  export function lyingTricepsExtension(
    props: ISet,
  ): IAutoMovieMotionHumanPlay {
    const { range = 1 } = props;
    const arms = (elbow: number): Shape["joints"] =>
      ({
        ...bothArms({ flexion: 90, abduction: 0 }, elbow),
        ...turned(PALMS_TO_FEET, elbow),
      });
    return lying("lyingTricepsExtension", props, 0, {
      rest: arms(0),
      effort: arms(110 * range),
    });
  }

  /**
   * Row one weight to the side of a level trunk that the other hand and knee hold up.
   *
   * @param props The set, the arm that rows and the clearance of the knee.
   * @returns The set, decided at the last `top<n>`. It ends standing after a `release`.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/126/single-arm-row/
   */
  export function supportedRow(
    props: ISupportedRow,
  ): IAutoMovieMotionHumanPlay {
    const { on, side, lift, range = 1, enter, release, load } = props;
    const other = AutoMovieMotionHumanSide.other(side);
    const mirror = side === "left" ? { mirrored: true as const } : {};
    // Stated for the right arm.
    const leaning = (upper: number, elbow: number): stagedExercise.IPosition => ({
      ...mirror,
      posture: {
        pitch: LEVEL,
        joints: {
          ...FLAT,
          leftUpperArm: { flexion: LEVEL, abduction: 0 }, leftLowerArm: { flexion: 0 },
          rightUpperArm: { flexion: upper, abduction: 5 }, rightLowerArm: { flexion: elbow },
          // The standing knee is soft.
          rightLowerLeg: { flexion: SOFT },
        },
      },
    });
    /** On the pad, some trunk lengths ahead of its middle. */
    const place = (ahead: number): IAutoMovieMotionFrameTarget => ({
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { from: on },
      y: { from: on },
      z: { from: on, shares: { shoulderHeight: ahead, hipHeight: -ahead } },
    });
    return stagedExercise({
      name: "supportedRow", set: props, load, lowers: "back", ends: release === undefined ? "leaning" : "standing",
      rest: leaning(LEVEL, 0), effort: leaning(toward(LEVEL, -15, range), 95 * range),
      contacts: ({ first, closes }) => [
        { effector: { type: "foot", side } },
        // The hand comes down before the foot goes up, and leaves after it has come down.
        ...(enter === undefined ? [] : [{ effector: { type: "foot" as const, side: other }, end: "entering" }]),
        {
          effector: { type: "hand", side: other }, target: place(0.5),
          ...(enter === undefined ? {} : { start: "entering" }), ...(release === undefined ? {} : { end: "leaving" }),
        },
        // @todo Waits for the support service to bear on a shin. Then `shin` joins `knee`, and
        //   the lower leg lies on the pad instead of only starting there.
        {
          effector: { type: "knee", side: other }, target: place(-0.5), lift,
          ...(enter === undefined ? {} : { start: first }), ...(release === undefined ? {} : { end: closes }),
        },
        ...(release === undefined ? [] : [{ effector: { type: "foot" as const, side: other }, target: entered(other), lift, start: "leaving" }]),
      ],
    });
  }

  /** Press a weight from beside or on the chest until the arms stand upright. */
  function pressed(
    name: string, props: ISloped, incline: number, lowest: IAutoMovieMotionFrameTarget,
  ): IAutoMovieMotionHumanPlay {
    const { range = 1 } = props;
    const rest = overShoulders(incline);
    return lying(name, props, incline, {
      rest: { ...bothArms({ flexion: 90 + incline, abduction: 0 }, 0), ...turned(PALMS_TO_FEET, 0) },
      effort: {
        // Upright forearms beside the chest: the upper arms turn out by the slope of the pad.
        ...bothArms({ flexion: toward(90 + incline, 0, range), abduction: 60 * range, twist: incline * range }, 100 * range),
        ...turned(PALMS_TO_FEET, 100 * range),
      },
      weight: {
        frame: CHEST, rest,
        effort: { type: "between", axes: "a", share: range, a: rest, b: {
          type: "proportional", of: CHEST, axes: "of", y: { from: lowest },
          // @todo Waits for a held path's `against`, which lays the bar's own surface on the
          //   skin. It then replaces the fifth of a hand's breadth that stands for its radius.
          z: { from: lowest, shares: { handBreadth: 0.2 } },
        } },
      },
    });
  }

  /** The arms of a set on the back, and a weight whose way they do not state. */
  interface IArms {
    readonly rest: Shape["joints"];
    readonly effort: Shape["joints"];
    readonly weight?: stagedExercise.IWeight;
  }

  /** Lie on the pad with both feet on the floor and lower a weight with the arms. */
  function lying(
    name: string,
    props: ISet,
    incline: number,
    { rest, effort, weight }: IArms,
  ): IAutoMovieMotionHumanPlay {
    const { on, enter, release, load } = props;
    const back = (arms: Shape["joints"]): stagedExercise.IPosition =>
      ({ posture: { pitch: incline - 90, joints: { ...FLAT, ...arms } } });
    return stagedExercise({
      name,
      set: props,
      load,
      lowers: "out",
      ends: release === undefined ? "lying" : "seated",
      rest: back(rest),
      effort: back(effort),
      weight,
      contacts: ({ first, closes }) => [
        ...SIDES.map((side): Contact => ({ effector: { type: "foot", side } })),
        { effector: { type: "pelvis", point: "seat" } },
        {
          effector: { type: "back" },
          target: on,
          ...(enter === undefined ? {} : { start: first }),
          ...(release === undefined ? {} : { end: closes }),
        },
      ],
      balance: "free",
    });
  }

  /**
   * A bar at the end of upright arms over the shoulders of a trunk that lies at a slope, the
   * palms up and toward the feet.
   *
   * In the trunk's own frame, +Y to the head and +Z out of the breast, the upright leans to
   * the head by the slope.
   */
  function overShoulders(incline: number): IAutoMovieMotionFrameTarget {
    const slope: number = (incline * Math.PI) / 180;
    const [head, breast] = [Math.sin(slope), Math.cos(slope)];
    const arm = (share: number) => ({
      from: SHOULDER,
      shares: { upperArm: share, forearm: share, hand: share * 0.45 },
    });
    // Out of the handle, away from palms that face halfway between up and the feet.
    const y = { x: 0, y: breast - head, z: -(head + breast) };
    return {
      type: "proportional",
      of: CHEST,
      axes: "of",
      y: arm(0.97 * head),
      z: arm(0.97 * breast),
      facing: { y, z: { x: 0, y: -y.z, z: y.y } },
    };
  }

  /** The angle a share of the way from one to another. */
  function toward(from: number, to: number, share: number): number {
    return from + (to - from) * share;
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

const SHOULDER: IAutoMovieMotionFrameTarget = {
  type: "place",
  name: "shoulder",
  side: "left",
};

/** The trunk in its own rest, neither bent nor arched. */
const FLAT: Shape["joints"] = { spine: { flexion: 0 }, chest: { flexion: 0 } };

/** Degrees a joint is bent that is not locked. */
const SOFT = 15;

/** Pitch of a trunk that is nearly level over a hand and a knee, degrees. */
const LEVEL = 80;

/** The share of the forearms' turn that brings the palms toward the feet over a body on its back. */
const PALMS_TO_FEET = -0.9;
