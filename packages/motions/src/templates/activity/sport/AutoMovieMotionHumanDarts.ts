import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanPartLimb,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { stretchedArm } from "../../../internal/sport/stretchedArm";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

type Arm = IAutoMovieMotionHumanPartReachArm<string>["props"];

/** Throws of a sporting dart. */
export namespace AutoMovieMotionHumanDarts {
  /** One throw of a held dart, with the arm of the sport or with joint angles of the author's own. */
  export type IThrow = IDelivery & ((IArmKeys & { point?: never }) | (IPointed & { [Key in keyof IArmKeys]?: never }));

  /** What the arm of the sport turns toward the board. */
  export interface IPointed {
    /**
     * The site at the dart's point, `+Y` the way it flies. From `ready` to the release
     * the arm holds it toward the board. The dart keeps the way the hand took it when
     * absent.
     */
    point?: string;
  }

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
            p.ready === undefined ? AutoMovieMotionHumanReach.arm(thrown(p))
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

  /** The arm of the sport, which holds the point of the dart toward the board while the hand has it. */
  function thrown({ dart, side, board, point }: IDelivery & IPointed): Arm {
    const reach = stretchedArm(side, DART_ARM);
    if (point === undefined) return reach;
    const [ready, release, relax] = DART_ARM.places;
    const pointed = (
      place: stretchedArm.IPlace & { start: string }
    ): Arm["stages"][number] => {
      const target: IAutoMovieMotionFrameTarget = {
        type: "aimed",
        at: stretchedArm.point(side, place),
        toward: board,
        roll: UPWARD,
      };
      return {
        type: "goal", start: place.start, end: place.start,
        goal: {
          effector: { type: "held", prop: dart, site: point }, target, align: "frame", track: "live",
          // Which side of the round barrel is up is the hand's to choose.
          freedom: { type: "slab", of: target, normal: { x: 0, y: 1, z: 0 } },
        },
      };
    };
    return {
      ...reach,
      stages: [
        pointed(ready),
        pointed(release),
        {
          type: "goal",
          start: relax.start,
          end: relax.start,
          goal: stretchedArm.goal(side, relax),
        },
      ],
    };
  }

  function arm(
    joints: IAutoMovieMotionHumanPosture["joints"]
  ): IAutoMovieMotionHumanPartLimb.IPosture {
    return {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      limbs: {},
      joints,
    };
  }
}

/**
 * The throwing arm: the dart before the face, up and ahead at the release, then stretched
 * toward the board. Authored form in directions from the shoulder and shares of the arm.
 */
const DART_ARM = {
  elbow: "down",
  places: [
    {
      start: "ready",
      out: -10,
      up: 50,
      stretch: 0.5,
      palm: { x: -1, y: 0, z: 0.5 },
      fingers: { x: 0, y: 1, z: 0 },
    },
    {
      start: "release",
      out: -5,
      up: 30,
      stretch: 0.8,
      palm: { x: -0.5, y: -0.3, z: 1 },
      fingers: { x: 0, y: 1, z: 0.3 },
    },
    {
      start: "relax",
      out: 0,
      up: 10,
      stretch: 0.97,
      palm: { x: 0, y: -1, z: 0 },
      fingers: { x: 0, y: 0, z: 1 },
    },
  ],
} as const satisfies stretchedArm.IProps;

/** A frame whose `+Z` is the world's up, which settles the turn about the dart. */
const UPWARD: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
  },
};
