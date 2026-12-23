import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { DRILL_MOVES } from "../../../internal/exercise/DRILL_MOVES";
import { exerciseArms } from "../../../internal/exercise/exerciseArms";
import type { IExerciseMove } from "../../../internal/exercise/IExerciseMove";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/** Standing drills and held stretches of a warm-up, over the feet that bear. */
export namespace AutoMovieMotionHumanDrill {
  /**
   * The drill.
   *
   * | Kind | Movement |
   * | --- | --- |
   * | `squat` | The hips go down until the thighs are level, the arms ahead |
   * | `kneeRaise` | One thigh comes level |
   * | `quadStretch` | One heel is drawn to the buttock by the hand of its side |
   * | `sideStretch` | One arm goes over the head and the trunk bends away from it |
   * | `shoulderStretch` | One straight arm lies across the chest, held by the other hand |
   * | `neckStretch` | The head bends toward one shoulder |
   * | `treePose` | One sole stands on the other thigh, the arms overhead |
   */
  export type Kind = keyof typeof DRILL_MOVES;

  export interface IDrill {
    kind: Kind;

    /** The side that works: the leg that rises, the arm that stretches, the shoulder the head bends to. */
    side: AutoMovieHumanSide;

    /**
     * Clinical angles of the effort in place of the drill's own, expressed on the working
     * side. The drill's own on any body when absent.
     */
    effort?: IAutoMovieMotionHumanPose.IBodyShape;

    /** Seconds before the first repetition. */
    enter: number;

    /** Seconds to the effort. */
    reach: number;

    /** Seconds in the effort. */
    hold: number;

    /** Seconds back to the stand. */
    return: number;

    /** Seconds after the last repetition. */
    release: number;

    /**
     * Whole repetitions.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;
    manner?: IAutoMovieMotionManner;
  }

  /**
   * Repeat a drill or hold a stretch over the feet that bear, and keep each held contact
   * until the release of its own repetition.
   *
   * @param props The drill, its side, its count and its seconds.
   * @returns The play. The effort stands at `bottom<n>` of a squat, `top<n>` of a knee
   *   raise and `held<n>` of a stretch.
   */
  export function drill(props: IDrill): IAutoMovieMotionHumanPlay {
    const { side, kind, count, manner } = props;
    const move: IExerciseMove = DRILL_MOVES[kind];
    const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const knee = kind === "kneeRaise";
    const squat = kind === "squat";
    const single = knee || kind === "quadStretch" || kind === "treePose";
    const departure = squat ? "lower" : knee ? "raise" : "reach";
    const effort = squat ? "bottom" : knee ? "top" : "held";
    const returning = squat ? "rise" : knee ? "lower" : "withdraw";
    const rest = squat ? "top" : "stood";
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "enter", length: props.enter },
      { name: departure, length: props.reach },
      { name: effort, length: props.hold, still: true },
      { name: returning, length: props.return },
      { name: rest, length: 0 },
      { name: "release", length: props.release },
      { name: "relax", length: 0 },
    ];
    const leave: string = props.hold === 0 ? effort : returning;
    // The author states an effort on the side that works; the drill's own is for the right.
    const reached = {
      posture: props.effort ?? move.effort,
      ...(props.effort === undefined && side === "left" ? { mirrored: true as const } : {}),
      stop: true,
    } as const;
    const cut = [{
      window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0, keep: ["stanceFoot"],
    }] as const;
    return {
      name: "drill",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "stance", operation: "support" },
        parts: [{ type: "inputs", name: "limbs", over: ["base"], chained: true }],
        policy: {
          decisive: `${effort}${count}`,
          interrupts: { stand: cut, walk: cut, workout: cut },
        },
      },
      binding: {
        cycle: { count, first: departure, last: rest, boundary: "next" },
        timing: { phases, ...(manner === undefined ? {} : { manner }) },
        operands: {
          stance: AutoMovieMotionHumanBase.support<string>({
            contacts: [
              { effector: { type: "foot", side: other } },
              ...(single ? [
                { effector: { type: "foot" as const, side }, end: `${departure}1` },
                { effector: { type: "foot" as const, side }, start: rest, end: "next" },
                { effector: { type: "foot" as const, side }, start: "release" },
              ] : [{ effector: { type: "foot" as const, side } }]),
            ],
            keys: [
              { time: effort, ...reached },
              ...(props.hold === 0 ? [] : [{ time: returning, ...reached }]),
              { time: rest, posture: "entered", stop: true },
            ],
            ends: "standing",
          }),
        },
        groups: {
          limbs: [
            ...(move.hands === undefined ? [] : exerciseArms(move.hands, side, {
              opens: `${departure}1`, closes: "release", start: departure, reached: effort, leave, back: rest, next: rest,
            })),
            ...(kind !== "treePose" ? [] : [AutoMovieMotionHumanReach.leg<string>({
              side, start: departure, back: rest,
              stages: [{
                type: "goal", start: effort, ...(leave === effort ? {} : { end: leave }), touch: true,
                goal: {
                  effector: { type: "foot", side, point: "sole" },
                  target: { type: "site", site: sided("thighInner", other) },
                  align: "contact",
                },
              }],
            })]),
          ],
        },
      },
    };
  }
}
