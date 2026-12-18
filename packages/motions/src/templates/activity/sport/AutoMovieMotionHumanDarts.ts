import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { defineHumanCuts } from "../../../internal/action-cuts/defineHumanCuts";
import { keyJoints } from "../../../internal/layered-action/keyJoints";
import { performLayered } from "../../../internal/layered-action/performLayered";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";

/** Throws of a sporting dart. */
export namespace AutoMovieMotionHumanDarts {
  /** One throw of a held dart. */
  export interface IThrow {
    /** The dart in the throwing hand. */
    dart: string;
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
    /** The arm's joint angles drawn back. */
    ready: IAutoMovieMotionHumanPosture["joints"];
    /** The arm's joint angles at the release. */
    released: IAutoMovieMotionHumanPosture["joints"];
    /** The arm's joint angles at the end of the follow-through. */
    followed: IAutoMovieMotionHumanPosture["joints"];
  }

  /**
   * Throw a held dart at a dartboard from a still stand.
   *
   * The arm takes the authored angles at `ready`, `release` and `relax`. The
   * hand opens at `release`, where the dart leaves for the board. Its arrival
   * scatters with the thrower's skill. A stand can cut in from `relax`.
   *
   * @param context The thrower, the dart, the board site, the arm's angles and
   *   the seconds.
   * @returns The throw, `release` decisive.
   * @see https://doi.org/10.1371/journal.pone.0088536 Nasu, Matsuo and Kadota (2014), release timing and throwing-arm trajectory.
   * @mechanics delegated
   */
  export function throwDart(
    context: IAutoMovieMotionHumanActionContext<IThrow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IThrow = context.params;
    return performLayered(context, {
      decisive: "release",
      interrupts: CUTS,
      timing: {
        phases: [
          { name: "prepare", length: p.prepare, fixed: true, event: false },
          { name: "ready", length: p.deliver, fixed: true },
          { name: "release", length: p.follow, fixed: true },
          { name: "relax", length: p.recover, fixed: true },
        ],
      },
      limbs: [
        AutoMovieMotionHumanPose.keys({
          channels: [`${p.side}Arm`],
          frame: "entry",
          keys: [
            keyJoints("start"),
            keyJoints("ready", p.ready),
            keyJoints("release", p.released),
            keyJoints("relax", p.followed),
            keyJoints("end"),
          ],
        }),
      ],
      effects: [
        AutoMovieMotionHumanCustody.prepareLaunch({
          prop: p.dart,
          sides: [p.side],
          time: "release",
          aim: { type: "target", target: p.board, duration: p.flight },
        }),
        AutoMovieMotionHumanHand.shape({
          side: p.side,
          shape: "flat",
          start: "release",
          end: "relax",
        }),
      ],
    });
  }

  const CUTS = defineHumanCuts({
    rows: [{ target: "stand", window: "fromRelax", blend: "smooth" }],
  });
}
