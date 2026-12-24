import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import type { repeatedExercise } from "../../../internal/exercise/repeatedExercise";
import { bothArms } from "../../../internal/exercise/shapes/bothArms";
import { bothKnees } from "../../../internal/exercise/shapes/bothKnees";
import { rangeShare } from "../../../internal/exercise/shapes/rangeShare";
import { stagedExercise } from "../../../internal/exercise/stagedExercise";
import { AutoMovieMotionHumanBar } from "./AutoMovieMotionHumanBar";

type Contact = stagedExercise.Contact;
type Shape = IAutoMovieMotionHumanPose.IBodyShape;

/**
 * Sets under a bar or two handles, with the seconds of a repetition stated as in every
 * exercise.
 *
 * All of them lift on the way out and lower on the way back: repetition `n` hangs from
 * straight arms at `bottom<n>` and is highest at `top<n>`.
 */
export namespace AutoMovieMotionHumanHang {
  /**
   * A set. `enter` takes the grip and leaves the floor, and `release` comes back to it. The
   * performer already hangs when `enter` is absent and stays there when `release` is.
   */
  export type ISet = repeatedExercise.IRepetition;

  /** A bar, and how the two hands lie on it. */
  export interface IOnBar {
    /** The middle of the bar, +X along it to the performer's left and +Y up. */
    bar: IAutoMovieMotionFrameTargetSite;

    /**
     * Metres between the two hands along the bar.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /** The palms face ahead or back; `overhand`, ahead, when absent. */
    grip?: "overhand" | "underhand";
  }

  /** A set of raises of the straight legs. */
  export interface IHangingLegRaise extends ISet, IOnBar {
    /**
     * Degrees the hips bend at the top; a right angle, with the legs level, when absent. The
     * toes come to the bar near the end of the hips' range.
     *
     * @exclusiveMinimum 0
     */
    raise?: number;
  }

  /** A set of rows under a bar at about the height of the hips. */
  export interface IInvertedRow extends ISet, IOnBar {
    /**
     * Pitch of the body as it hangs from straight arms, degrees: -90 level on the back, 0
     * upright. -75 when absent. The height of the bar has the last word.
     *
     * @minimum -90
     * @maximum 0
     */
    pitch?: number;

    /**
     * Degrees the elbows bend as the chest comes to the bar; 120 when absent.
     *
     * @exclusiveMinimum 0
     * @maximum 150
     */
    depth?: number;
  }

  /** A set of pull-ups on two parallel handles. */
  export interface INeutralPullUp extends ISet {
    /** The middle of the handle for each hand, +Z along it ahead and +Y up. */
    handles: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTargetSite>>;

    /**
     * Degrees the elbows bend at the top; 125 when absent, with the chin over the handles.
     *
     * @exclusiveMinimum 0
     * @maximum 150
     */
    depth?: number;
  }

  /**
   * Raise both straight legs before a hanging body without a swing, and lower them.
   *
   * @param props The set, the bar and the height of the legs.
   * @returns The set, decided at the last `top<n>`.
   * @see https://catalystathletics.com/exercise/45/Hanging-Leg-Raise/
   */
  export function hangingLegRaise(
    props: IHangingLegRaise,
  ): IAutoMovieMotionHumanPlay {
    const { raise = 90 } = props;
    return hung("hangingLegRaise", props, onBar(props), {
      pitch: 0,
      joints: {
        ...DEAD_HANG.joints, leftUpperLeg: { flexion: raise }, rightUpperLeg: { flexion: raise },
        // The pelvis curls up with the legs.
        spine: { flexion: rangeShare(0.4) },
      },
    });
  }

  /**
   * Pull the straight body from the heels up to a low bar until the chest is at it.
   *
   * The performer lies on the back under the bar as the set is entered.
   *
   * @param props The set, the bar and the slope of the body.
   * @returns The set, decided at the last `top<n>`. It ends lying after a `release`.
   * @see https://en.wikipedia.org/wiki/Inverted_row
   * @see https://pubmed.ncbi.nlm.nih.gov/26422610/
   */
  export function invertedRow(props: IInvertedRow): IAutoMovieMotionHumanPlay {
    const { enter, release, pitch = -75, depth = 120 } = props;
    const { left, right } = onBar(props);
    const straight = { spine: { flexion: 0 }, chest: { flexion: 0 }, ...LEGS };
    return stagedExercise({
      name: "invertedRow", set: props, lowers: "back", ends: release === undefined ? "leaning" : "lying",
      // Plumb arms stand square to a level trunk, and in line with an upright one.
      rest: { posture: { pitch, joints: { ...straight, ...bothArms({ flexion: 180 + pitch, abduction: 0 }, 0) } } },
      effort: { posture: { pitch, joints: { ...straight, ...bothArms({ flexion: 0, abduction: 40 }, depth) } } },
      contacts: () => {
        const window = {
          ...(enter === undefined ? {} : { start: "entering" }), ...(release === undefined ? {} : { end: "leaving" }),
        };
        const lying = [{ type: "pelvis", point: "seat" }, { type: "back" }] as const;
        return [
          ...(enter === undefined ? [] : lying.map((effector): Contact => ({ effector, end: "entering" }))),
          { effector: { type: "hand", side: "left" }, kind: "grip", target: left, ...window },
          { effector: { type: "hand", side: "right" }, kind: "grip", target: right, ...window },
          ...SIDES.map((side): Contact => ({ effector: { type: "foot", side, point: "heel" }, ...window })),
          ...(release === undefined ? [] : lying.map((effector): Contact => ({ effector, start: "leaving" }))),
        ];
      },
      balance: "free",
    });
  }

  /**
   * Pull up between two parallel handles with the palms facing one another.
   *
   * @param props The set and the handles.
   * @returns The set, decided at the last `top<n>`.
   * @see https://doi.org/10.1016/j.jelekin.2016.11.004
   */
  export function neutralPullUp(
    props: INeutralPullUp,
  ): IAutoMovieMotionHumanPlay {
    const { handles, depth = 125 } = props;
    // The elbows come down ahead of the ribs.
    return hung(
      "neutralPullUp",
      props,
      {
        left: neutral(handles.left, "left"),
        right: neutral(handles.right, "right"),
      },
      {
        pitch: 0,
        joints: { ...LEGS, ...bothArms({ flexion: 45, abduction: 5 }, depth) },
      },
    );
  }

  type Stations = Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>;

  /** Hang from both hands, reach a position and lower to the hang again. */
  function hung(
    name: string,
    props: ISet,
    at: Stations,
    top: Shape,
  ): IAutoMovieMotionHumanPlay {
    const { enter, release } = props;
    return stagedExercise({
      name,
      set: props,
      lowers: "back",
      ends: release === undefined ? "hanging" : "standing",
      rest: { posture: DEAD_HANG },
      effort: { posture: top },
      entering: { posture: REACHING },
      leaving: { posture: REACHING },
      contacts: () =>
        SIDES.flatMap((side): Contact[] => [
          ...(enter === undefined ? [] : [{ effector: { type: "foot" as const, side }, end: "entering" }]),
          {
            effector: { type: "hand", side },
            kind: "grip",
            target: at[side],
            ...(enter === undefined ? {} : { start: "entering" }),
            ...(release === undefined ? {} : { end: "leaving" }),
          },
          ...(release === undefined ? [] : [{ effector: { type: "foot" as const, side }, start: "leaving" }]),
        ]),
      balance: "free",
    });
  }

  function onBar({ bar, width, grip = "overhand" }: IOnBar): Stations {
    return AutoMovieMotionHumanBar.grips({ bar, width, grip });
  }

  /**
   * A hand round a handle that runs ahead, the palm toward the other hand and the thumb
   * back. It is half a turn about the slant between the handle's side and its top.
   */
  function neutral(
    handle: IAutoMovieMotionFrameTargetSite,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "offset",
      of: handle,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: {
          x: side === "left" ? -Math.SQRT1_2 : Math.SQRT1_2,
          y: -Math.SQRT1_2,
          z: 0,
          w: 0,
        },
      },
    };
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

const LEGS: Shape["joints"] = {
  ...bothKnees(0),
  leftUpperLeg: { flexion: 0 },
  rightUpperLeg: { flexion: 0 },
};

const RAISED = bothArms({ flexion: 0, abduction: 180 }, 0);

/** Straight from the hands to the feet. */
const DEAD_HANG: Shape = { pitch: 0, joints: { ...LEGS, ...RAISED } };

/** Standing under the bar with the hands on it, the shoulders drawn up to reach it. */
const REACHING: Shape = {
  pitch: 0,
  joints: {
    ...RAISED,
    leftShoulder: { abduction: rangeShare(0.8) },
    rightShoulder: { abduction: rangeShare(0.8) },
  },
};
