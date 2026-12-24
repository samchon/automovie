import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IExerciseLayers } from "../../../internal/exercise/IExerciseLayers";
import type { IExerciseLoad } from "../../../internal/exercise/IExerciseLoad";
import type { exerciseClock } from "../../../internal/exercise/exerciseClock";
import type { repeatedExercise } from "../../../internal/exercise/repeatedExercise";
import { bothKnees } from "../../../internal/exercise/shapes/bothKnees";
import { rangeShare } from "../../../internal/exercise/shapes/rangeShare";
import { stagedExercise } from "../../../internal/exercise/stagedExercise";
import { entered } from "../../../internal/exercise/stations/entered";
import { stretchedArm } from "../../../internal/sport/stretchedArm";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanCarrying } from "../../interaction/carrying/AutoMovieMotionHumanCarrying";

type Contact = stagedExercise.Contact;
type Position = stagedExercise.IPosition;
type Shape = IAutoMovieMotionHumanPose.IBodyShape;

/**
 * Exercises that carry, throw or stand up with a weight.
 *
 * | Exercise | The weight | The body |
 * | --- | --- | --- |
 * | `farmersCarry` | one in each hand, beside the thighs | walks a route |
 * | `medicineBallSlam` | a ball between both hands | swings it overhead and throws it at the floor |
 * | `turkishGetUp` | one over a straight arm | stands up from the back and lies down again |
 */
export namespace AutoMovieMotionHumanLoaded {
  /** One walk with a weight in each hand. */
  export interface IFarmersCarry {
    /** The weight each hand already holds. */
    load: IExerciseLoad.IEachHand;

    /** Where the walk goes, and its gait. Turn around and return in a set of its own. */
    route: IAutoMovieMotionHumanBase.IRoute;

    /**
     * Seconds of the walk.
     *
     * @exclusiveMinimum 0
     */
    seconds: number;

    /**
     * Seconds the weights are held after it; let go of them with the next action.
     *
     * @minimum 0
     */
    hold: number;

    /**
     * Degrees the arms are let out from the plumb, which keep a broad weight off the leg; 5
     * when absent.
     *
     * @minimum 0
     */
    aside?: number;
  }

  /** A set of slams. */
  export interface IMedicineBallSlam extends repeatedExercise.IRepetition {
    /** The round ball both hands already hold, one from each side. */
    ball: string;

    /**
     * Seconds from the ball overhead to its release at the end of the throw.
     *
     * @exclusiveMinimum 0
     */
    slam: number;

    /**
     * Seconds from the release until the ball is back before the chest, or until the body
     * stands there without it.
     *
     * @exclusiveMinimum 0
     */
    rebound: number;

    /**
     * Degrees the knees bend with the ball between the legs and at the end of the throw; 60
     * when absent.
     *
     * @minimum 0
     * @maximum 120
     */
    depth?: number;

    /**
     * Metres per second of the last throw, after which the ball stays down, as a ball that
     * does not bounce must. The last ball is caught like the others when absent.
     *
     * @exclusiveMinimum 0
     */
    leaves?: number;
  }

  /** A set of get-ups. */
  export interface ITurkishGetUp extends repeatedExercise.IRepetition {
    /** The arm that holds the weight up, whose foot is planted; the other hand and knee help. */
    side: AutoMovieHumanSide;

    /** The weight that hand already holds; an empty hand when absent. */
    weight?: string;
  }

  /**
   * Walk with a weight in each hand, the arms straight beside the thighs.
   *
   * @param props The weights, the way and its seconds.
   * @returns The walk, decided at `arrive`. It ends standing with the weights in the hands.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/359/farmer-s-carry
   */
  export function farmersCarry(
    props: IFarmersCarry,
  ): IAutoMovieMotionHumanPlay {
    const { load, aside = 5, ...walk } = props;
    const hung = (
      side: AutoMovieHumanSide,
    ): AutoMovieMotionHumanCarrying.IHungLoad =>
      ({ prop: load.props[side], side, stretch: STRAIGHT, aside });
    return {
      ...AutoMovieMotionHumanCarrying.walkWithLoad({ ...walk, loads: [hung("left"), hung("right")] }),
      name: "farmersCarry",
    };
  }

  /**
   * Swing a ball from between the legs overhead, throw it straight down and catch it again.
   *
   * Repetition `n` lowers the hips from `eccentricStart<n>` to `bottom<n>`, swings the ball up
   * from `concentricStart<n>` to `overhead<n>`, brings it ahead of the head at `driven<n>`,
   * lets it go at `thrown<n>` and has it back before the chest at `top<n>`.
   *
   * @param props The set, the ball and the seconds of the throw.
   * @returns The set, decided at the last `bottom<n>`. It ends standing.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/182/overhead-slams/
   */
  export function medicineBallSlam(
    props: IMedicineBallSlam,
  ): IAutoMovieMotionHumanPlay {
    const { ball, slam, rebound, depth = 60, leaves, count, release } = props;
    const layers = (
      { first, repetitions, held }: exerciseClock.IClock,
    ): IExerciseLayers => {
      const palm = (
        place: IBallPlace,
        start: string,
        end: string = start,
      ): stretchedArm.IProps["places"][number] =>
        ({
          from: "middle",
          out: 0,
          beside: ball,
          palm: IN,
          ...place,
          start,
          end,
        });
      return {
        parts: [{ type: "inputs", name: "ball", over: ["base"], chained: true }],
        groups: { ball: [
          ...SIDES.map((side) => {
            const { back, ...arm } = stretchedArm(side, {
              // The palms lie on the ball and do not close on it.
              elbow: "down", shape: "flat",
              places: [
                palm(BEFORE_CHEST, first),
                ...repetitions.flatMap(({ n, reached, turn, home, next }) => [
                  palm(BETWEEN_LEGS, reached, held.effort ? turn : reached), palm(RISING, `risen${n}`),
                  palm(BEHIND_HEAD, `overhead${n}`), palm(DRIVEN, `driven${n}`), palm(THROWN, `thrown${n}`),
                  palm(BEFORE_CHEST, home, held.rest ? next : home),
                ]),
              ],
            });
            return AutoMovieMotionHumanReach.arm<string>(release === undefined ? arm : { ...arm, back });
          }),
          ...repetitions.map(({ n, home }) => AutoMovieMotionHumanCustody.prepareLaunch<string>({
            prop: ball, sides: SIDES, time: `thrown${n}`,
            ...(n === 1 ? {} : { start: repetitions[n - 2]!.home }),
            aim: leaves !== undefined && n === count
              ? { type: "velocity", velocity: { x: 0, y: -leaves, z: 0 } } : { type: "rebound", time: home },
          })),
        ] },
      };
    };
    return stagedExercise({
      name: "medicineBallSlam", set: props, layers, lowers: "out", ends: "standing", balance: "free",
      rest: { posture: { pitch: 0, joints: { ...FLAT, ...bothKnees(0) } } },
      effort: { posture: hinged(50, depth) },
      back: [{ name: "risen", share: 0.6, at: passing({ pitch: 0, joints: { ...FLAT, ...bothKnees(0) } }) }],
      after: [
        { name: "overhead", length: { type: "part", of: slam, share: 0.5 }, at: passing(TALL) },
        { name: "driven", length: { type: "part", of: slam, share: 0.5 } },
        { name: "thrown", length: rebound, fixed: true, at: passing(hinged(45, depth)) },
      ],
      contacts: ({ repetitions }) => SIDES.flatMap((side): Contact[] => [
        { effector: { type: "foot", side }, end: "risen1" },
        ...repetitions.flatMap(({ n }): Contact[] => [
          { effector: { type: "foot", side, point: "ball" }, kind: "pivot", start: `risen${n}`, end: `thrown${n}` },
          { effector: { type: "foot", side }, target: entered(side), start: `thrown${n}`, ...(n === count ? {} : { end: `risen${n + 1}` }) },
        ]),
      ]),
    });
  }

  /**
   * Stand up from the back with a weight over one straight arm, and lie down again.
   *
   * On the way up the trunk rises onto the free hand at `propped<n>`, the hips lift at
   * `bridged<n>`, the free knee comes under them at `knelt<n>`, the trunk stands over it at
   * `rose<n>`, and the body stands at `top<n>`. The way down passes `lowered<n>`, `handed<n>`,
   * `swept<n>` and `sat<n>`.
   *
   * Stage the performer on the back. An `enter` of the set brings the weight up over the
   * shoulder and the planted foot to the floor.
   *
   * @param props The set, the arm and the weight.
   * @returns The set, decided at the last `top<n>`. It ends lying.
   * @see https://www.acefitness.org/resources/everyone/exercise-library/388/turkish-get-up/
   * @see https://www.nsca.com/education/articles/kinetic-select/turkish-get-up
   */
  export function turkishGetUp(
    props: ITurkishGetUp,
  ): IAutoMovieMotionHumanPlay {
    const { side, weight, enter, release } = props;
    const free = AutoMovieMotionHumanSide.other(side);
    const at = (posture: Shape): Position =>
      ({
        posture,
        stop: false,
        ...(side === "left" ? { mirrored: true as const } : {}),
      });
    const layers = ({ first, closes }: exerciseClock.IClock): IExerciseLayers => ({
      parts: [{ type: "inputs", name: "arm", over: ["base"] }],
      groups: {
        arm: [
          AutoMovieMotionHumanReach.arm<string>({
            side,
            start: "start",
            recourse: [],
            stages: [
              { type: "goal", start: first, end: closes, goal: aloft(side) },
            ],
            ...(release === undefined ? {} : { back: "end" }),
          }),
        ],
      },
    });
    return stagedExercise({
      name: "turkishGetUp", set: props, layers, lowers: "back", ends: "lying", balance: "free",
      ...(weight === undefined ? {} : { load: { prop: weight, hand: side } }),
      rest: at(SUPINE), effort: at(STOOD),
      out: [
        { name: "propped", share: 0.2, at: at(PROPPED) }, { name: "bridged", share: 0.4, at: at(BRIDGED) },
        { name: "knelt", share: 0.6, at: at(KNELT) }, { name: "rose", share: 0.75, at: at(HALF_KNELT) },
      ],
      back: [
        { name: "lowered", share: 0.25, at: at(HALF_KNELT) }, { name: "handed", share: 0.4, at: at(KNELT) },
        { name: "swept", share: 0.6, at: at(BRIDGED) }, { name: "sat", share: 0.8, at: at(PROPPED) },
      ],
      contacts: ({ first, closes, repetitions, held }) => {
        // A leg lies as it was entered while the set is entered and left.
        const set = {
          ...(enter === undefined ? {} : { start: first }), ...(release === undefined ? {} : { end: closes }),
        };
        /** On the floor until the first repetition lifts it, and again after each one. */
        const lies = (
          effector: Contact["effector"], leaves: string, lands: string, within: { start?: string; end?: string } = {},
        ): Contact[] => [
          { effector, ...within, end: `${leaves}1` },
          ...repetitions.map(({ n }): Contact =>
            ({ effector, ...within, start: `${lands}${n}`, ...(n === repetitions.length ? {} : { end: `${leaves}${n + 1}` }) })),
        ];
        return [
          { effector: { type: "foot", side }, ...set },
          ...lies({ type: "back" }, "concentricStart", "bottom"),
          ...lies({ type: "pelvis", point: "seat" }, "propped", "sat"),
          ...lies({ type: "foot", side: free, point: "heel" }, "bridged", "swept", set),
          ...repetitions.flatMap(({ n, reached, turn }): Contact[] => [
            { effector: { type: "hand", side: free }, start: `propped${n}`, end: `knelt${n}` },
            { effector: { type: "knee", side: free }, start: `knelt${n}`, end: `rose${n}` },
            // The free foot stands beside the planted one for as long as the body stays up.
            ...(held.effort ? [{ effector: { type: "foot" as const, side: free }, start: reached, end: turn }] : []),
            { effector: { type: "knee", side: free }, start: `lowered${n}`, end: `handed${n}` },
            { effector: { type: "hand", side: free }, start: `handed${n}`, end: `sat${n}` },
          ]),
        ];
      },
    });
  }

  /** The hips back over bent knees and a flat back. */
  function hinged(pitch: number, knees: number): Shape {
    return { pitch, joints: { ...FLAT, ...bothKnees(knees) } };
  }

  /** A position passed without a stop. */
  function passing(posture: Shape): Position {
    return { posture, stop: false };
  }

  /** The palm straight above its own shoulder, facing ahead, however the trunk lies. */
  function aloft(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorGoal {
    const shoulder: IAutoMovieMotionFrameTarget = {
      type: "place",
      name: "shoulder",
      side,
    };
    const above: IAutoMovieMotionFrameTarget = {
      type: "extended", limb: "arm", side, share: STRAIGHT,
      // The line leaves the shoulder along the +Z of this frame, which points up.
      of: { type: "proportional", of: { type: "between", a: shoulder, b: shoulder, axes: "root" }, pitch: -90 },
    };
    return {
      effector: { type: "hand", side, surface: "palm" },
      target: {
        type: "proportional",
        of: { type: "between", a: above, b: above, axes: "root" },
        facing: { y: AHEAD, z: UP, exact: "y" },
      },
      align: "frame",
      track: "live",
    };
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** Toward the other hand, as the left palm sees it. */
const IN: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };

/** Where the ball is, seen from midway between the shoulders. */
type IBallPlace = Pick<stretchedArm.IPlace, "up" | "stretch" | "fingers">;

const BEFORE_CHEST: IBallPlace = {
  up: -30,
  stretch: 0.5,
  fingers: { x: 0, y: 1, z: 1 },
};

/** Behind the plumb line of the shoulders. */
const BETWEEN_LEGS: IBallPlace = { up: -105, stretch: 0.95, fingers: DOWN };
const RISING: IBallPlace = { up: 0, stretch: 0.95, fingers: AHEAD };

/** Over the head and behind it, on bent elbows. */
const BEHIND_HEAD: IBallPlace = { up: 115, stretch: 0.8, fingers: UP };
const DRIVEN: IBallPlace = {
  up: 40,
  stretch: 0.95,
  fingers: { x: 0, y: 1, z: 1 },
};
const THROWN: IBallPlace = { up: -65, stretch: 0.95, fingers: DOWN };

/** The share of its length at which an arm is straight without a lock. */
const STRAIGHT = 0.98;

/** The trunk in its own rest, neither bent nor arched. */
const FLAT: Shape["joints"] = { spine: { flexion: 0 }, chest: { flexion: 0 } };

/** On the balls of the feet, leaning back a little. */
const TALL: Shape = {
  pitch: -5,
  joints: {
    ...bothKnees(0),
    leftFoot: { flexion: rangeShare(-0.75) },
    rightFoot: { flexion: rangeShare(-0.75) },
  },
};

// The positions of a get-up, stated for a weight in the right hand.

const SUPINE: Shape = {
  pitch: -90,
  joints: {
    // A knee bent twice as far as its hip has its sole at the height of the hips.
    ...FLAT, rightUpperLeg: { flexion: 55 }, rightLowerLeg: { flexion: 110 },
    leftUpperLeg: { flexion: 0, abduction: 40 }, leftLowerLeg: { flexion: 0 },
    leftUpperArm: { flexion: 0, abduction: 80 }, leftLowerArm: { flexion: 0 },
  },
};

/** Sitting back on the free hand, the free leg still along the floor. */
const PROPPED: Shape = {
  pitch: -50,
  roll: -10,
  joints: {
    rightLowerLeg: { flexion: 110 },
    leftUpperLeg: { flexion: 40, abduction: 40 },
    leftLowerLeg: { flexion: 0 },
    leftUpperArm: { flexion: -35, abduction: 35 },
    leftLowerArm: { flexion: 0 },
  },
};

/** One line from the free heel to the free shoulder, between the planted foot, that heel and the hand. */
const BRIDGED: Shape = {
  pitch: -60,
  roll: -15,
  joints: {
    ...FLAT,
    rightLowerLeg: { flexion: 90 },
    leftUpperLeg: { flexion: 0 },
    leftLowerLeg: { flexion: 0 },
    leftUpperArm: { flexion: -45, abduction: 40 },
    leftLowerArm: { flexion: 0 },
  },
};

/** The free knee under the hips, the trunk leaning over a hand that hangs plumb from its shoulder. */
const KNELT: Shape = {
  pitch: 10,
  roll: -50,
  joints: {
    ...FLAT,
    rightLowerLeg: { flexion: 90 },
    leftUpperLeg: { flexion: 10, abduction: 40 },
    leftLowerLeg: { flexion: 100 },
    leftUpperArm: { flexion: 10, abduction: 50 },
    leftLowerArm: { flexion: 0 },
  },
};

const HALF_KNELT: Shape = {
  pitch: 0,
  joints: {
    ...FLAT,
    rightUpperLeg: { flexion: 90 },
    rightLowerLeg: { flexion: 90 },
    leftUpperLeg: { flexion: 0 },
    leftLowerLeg: { flexion: 90 },
    leftUpperArm: { flexion: 0, abduction: 5 },
    leftLowerArm: { flexion: 0 },
  },
};

const STOOD: Shape = {
  pitch: 0,
  joints: {
    ...FLAT,
    leftUpperLeg: { flexion: 0 },
    rightUpperLeg: { flexion: 0 },
    ...bothKnees(0),
    leftUpperArm: { flexion: 0, abduction: 5 },
    leftLowerArm: { flexion: 0 },
  },
};
