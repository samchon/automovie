import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieMotionHumanPartLimb,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand as Hand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose as Pose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** A shared count with a separately chosen sign for each player. */
export namespace AutoMovieMotionHumanPlay {
  export type Sign = "rock" | "paper" | "scissors";
  export type FingerPose = Readonly<Record<
    IAutoMovieMotionHumanHandSequencePose["digit"],
    Pick<IAutoMovieMotionHumanHandSequencePose, "flexion" | "spread">
  >>;

  export interface IRockPaperScissors {
    side: AutoMovieHumanSide;
    sign: Sign;
    /** The ready fist and the player's three authored sign shapes. */
    fist: FingerPose;
    signs: Readonly<Record<Sign, FingerPose>>;
    /** Seconds per count and seconds to the peak within a pump. */
    beat: number;
    rise: number;
    /** Seconds showing the sign and returning to the entered pose. */
    hold: number;
    recover: number;
    /** Elbow flexion added at ready and additional flexion at each peak, in degrees. */
    flexion: number;
    pump: number;
    /** Inertialization time for a gesture starting during recovery, in seconds. */
    blend?: number;
  }

  /** Prepare, pump three times and reveal on the next count. */
  export function rockPaperScissors(
    p: IRockPaperScissors,
  ): Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding"> {
    const arm = (flexion: number): IAutoMovieMotionHumanPartLimb.IPosture => ({
      root: { x: 0, y: 0, z: 0 }, pitch: 0, yaw: 0, roll: 0, limbs: {},
      joints: { [`${p.side}LowerArm`]: [flexion, 0, 0] },
    });
    const pumps = ["pump1", "pump2", "pump3"];
    const shown = digits(p.signs[p.sign]);
    return {
      name: "rockPaperScissors",
      law: {
        type: "human", base: Base.entered(), timing: { type: "input" },
        parts: [{ type: "inputs", name: "round", over: ["base"] }],
        policy: { decisive: "reveal" },
      },
      binding: {
        ...(p.blend === undefined ? {} : { interrupts: { gesture: [{
          window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0, blend: p.blend,
        }] } }),
        timing: { phases: [
          { name: "ready", length: p.beat, fixed: true },
          ...pumps.flatMap((name) => [
            { name, length: p.rise, fixed: true },
            { name: name + "Peak", length: p.beat - p.rise, fixed: true },
          ]),
          { name: "show", length: p.beat, fixed: true },
          { name: "reveal", length: p.hold, fixed: true },
          { name: "relax", length: p.recover, fixed: true },
        ] },
        groups: {
          round: [
            Pose.keys({
              frame: "entry", channels: [`${p.side}Arm`],
              keys: [
                { time: "start", posture: arm(0) },
                ...pumps.flatMap((time) => [
                  { time, posture: arm(p.flexion) },
                  { time: time + "Peak", posture: arm(p.flexion + p.pump) },
                ]),
                { time: "show", posture: arm(p.flexion) },
                { time: "reveal", posture: arm(p.flexion) },
                { time: "relax", posture: arm(p.flexion) },
                { time: "end", posture: arm(0) },
              ],
            }),
            Hand.sequence({
              side: p.side, back: "end",
              keys: [
                { time: "pump1", digits: digits(p.fist), stop: true },
                { time: "show", digits: digits(p.fist), stop: true },
                { time: "reveal", digits: shown, stop: true },
                { time: "relax", digits: shown, stop: true },
              ],
            }),
          ],
        },
      },
    };
  }

  function digits(shape: FingerPose): IAutoMovieMotionHumanHandSequencePose[] {
    return (["thumb", "index", "middle", "ring", "little"] as const).map(
      (digit) => ({ type: "pose", digit, ...shape[digit] }),
    );
  }
}

