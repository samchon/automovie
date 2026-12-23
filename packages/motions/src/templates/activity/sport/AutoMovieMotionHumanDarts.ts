import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanPartLimb,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { stretchedArm } from "../../../internal/sport/stretchedArm";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** Throws of a sporting dart. */
export namespace AutoMovieMotionHumanDarts {
  /** One throw of a held dart, with the arm of the sport or with joint angles of the author's own. */
  export type IThrow = IDelivery & (IArmKeys | { [Key in keyof IArmKeys]?: never });

  /** The dart, its way to the board and the pace of the throw. */
  export interface IDelivery {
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
  }

  /** The throwing arm by its joint angles. */
  export interface IArmKeys {
    /** The arm's joint angles drawn back. */
    ready: IAutoMovieMotionHumanPosture["joints"];
    /** The arm's joint angles at the release. */
    released: IAutoMovieMotionHumanPosture["joints"];
    /** The arm's joint angles at the end of the follow-through. */
    followed: IAutoMovieMotionHumanPosture["joints"];
  }

  /**
   * Throw a held dart at the board from a standing stance.
   *
   * The dart is drawn back before the face over a raised elbow at `ready`, leaves the hand
   * at `release` as the forearm swings up and ahead, and the arm ends stretched toward the
   * board at `relax`. Joint angles of the author's own replace this arm.
   *
   * @param p The dart, the hand, the board and the pace.
   * @returns The throw, decided at `release`. It ends in the stance it was entered in.
   * @see https://doi.org/10.1371/journal.pone.0088536
   */
  export function throwDart(
    p: IThrow,
  ): IAutoMovieMotionHumanPlay {
    return {
      name: "throwDart",
      law: {
        type: "human", timing: { type: "input" },
        base: AutoMovieMotionHumanBase.enteredStanding(),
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
            p.ready === undefined ? AutoMovieMotionHumanReach.arm(stretchedArm(p.side, DART_ARM))
              : AutoMovieMotionHumanPose.keys({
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

/**
 * The throwing arm: the dart before the face, up and ahead at the release, then stretched
 * toward the board. Authored form in directions from the shoulder and shares of the arm.
 */
const DART_ARM: stretchedArm.IProps = {
  elbow: "down",
  places: [
    { start: "ready", out: -10, up: 50, stretch: 0.5, palm: { x: -1, y: 0, z: 0.5 }, fingers: { x: 0, y: 1, z: 0 } },
    { start: "release", out: -5, up: 30, stretch: 0.8, palm: { x: -0.5, y: -0.3, z: 1 }, fingers: { x: 0, y: 1, z: 0.3 } },
    { start: "relax", out: 0, up: 10, stretch: 0.97, palm: { x: 0, y: -1, z: 0 }, fingers: { x: 0, y: 0, z: 1 } },
  ],
};
