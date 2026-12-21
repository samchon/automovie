import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanPartLimb,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";

/** Throws of a sporting dart. */
export namespace AutoMovieMotionHumanDarts {
  /** One throw of a held dart. */
  export interface IThrow {
    /** The dart in the throwing hand. */
    dart: string;
    /** Seconds for a cut to standing from relax, when requested. */
    blend?: number;
    /** The throwing hand. */
    side: AutoMovieHumanSide;
    /** The scoring site on the dartboard. */
    board: IAutoMovieMotionFrameTargetSite & { entity: string };
    /**
     * Seconds from the release to the board.
     *
     * @exclusiveMinimum 0
     */
    flight: number;
    /** Seconds from the entry to the drawn-back arm. */
    prepare: number;
    /** Seconds from the drawn-back arm to the release. */
    deliver: number;
    /** Seconds from the release to the end of the follow-through. */
    follow: number;
    /** Seconds from the follow-through back to the entry arm. */
    recover: number;
    /** Optional admitted target radius in metres. */
    tolerance?: number;
    /** The arm's joint angles drawn back. */
    ready: IAutoMovieMotionHumanPosture["joints"];
    /** The arm's joint angles at the release. */
    released: IAutoMovieMotionHumanPosture["joints"];
    /** The arm's joint angles at the end of the follow-through. */
    followed: IAutoMovieMotionHumanPosture["joints"];
  }

  /**
   * Release the dart at the authored arm key and open the hand through follow-through.
   * @see https://doi.org/10.1371/journal.pone.0088536
   */
  export function throwDart(
    p: IThrow,
  ): Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding"> {
    return {
      name: "throwDart",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "enteredStanding", props: {} },
        parts: [{ type: "inputs", name: "delivery", over: ["base"], chained: true }],
        policy: { decisive: "release" },
      },
      binding: {
        ...(p.blend === undefined ? {} : {
          interrupts: {
            stand: [{ window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0, blend: p.blend }],
          },
        }),
        timing: {
          phases: [
            { name: "prepare", length: p.prepare, fixed: true, event: false },
            { name: "ready", length: p.deliver, fixed: true },
            { name: "release", length: p.follow, fixed: true },
            { name: "relax", length: p.recover, fixed: true },
          ],
        },
        groups: {
          delivery: [
            AutoMovieMotionHumanPose.keys({
              channels: [`${p.side}Arm`], frame: "entry",
              keys: [
                { time: "start", posture: arm({}) },
                { time: "ready", posture: arm(p.ready) },
                { time: "release", posture: arm(p.released) },
                { time: "relax", posture: arm(p.followed) },
                { time: "end", posture: arm({}) },
              ],
            }),
            AutoMovieMotionHumanCustody.prepareLaunch({
              prop: p.dart, sides: [p.side], time: "release",
              aim: {
                type: "target",
                target: p.board,
                duration: p.flight,
                ...(p.tolerance === undefined ? {} : { tolerance: p.tolerance }),
              },
            }),
            AutoMovieMotionHumanHand.shape({
              side: p.side, shape: "flat", start: "release", end: "relax",
            }),
          ],
        },
      },
    };
  }

  function arm(joints: IAutoMovieMotionHumanPosture["joints"]): IAutoMovieMotionHumanPartLimb.IPosture {
    return { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, limbs: {}, joints };
  }
}
