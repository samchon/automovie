import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBaseClimbBranches,
  IAutoMovieMotionHumanBaseClimbLadder,
  IAutoMovieMotionHumanClimbLadder,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight as Flight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

/** Climbing ladders and trees with both hands, and dropping from a branch. */
export namespace AutoMovieMotionHumanLadderTreeClimb {
  /** A drop from a hang to the ground below. */
  export interface IBranchDrop {
    /**
     * Seconds to keep the entry grips before release. Zero releases on entry.
     *
     * @minimum 0
     */
    holdSeconds: number;

    /**
     * Positive seconds from touchdown to the recovered standing posture.
     *
     * @exclusiveMinimum 0
     */
    recover: number;
  }

  /**
   * Let go of a hang and land standing on the ground below.
   *
   * Enter hanging with both feet clear. Gravity times the fall. `release` opens
   * it, `land` is the touchdown and `arrive` the recovered stance.
   *
   * @param props The hold before release and the landing recovery duration.
   * @returns The drop declaration.
   */
  export function dropFromBranch({ holdSeconds, recover }: IBranchDrop): IPlay {
    return {
      name: "dropFromBranch",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: { require: { base: "hanging" } } },
        parts: [
          { type: "input", name: "fall", operation: "flightFall", over: ["base"], as: "air" },
          { type: "input", name: "land", operation: "flightLand", over: ["base", "air"] },
        ],
        policy: { family: "dropFromBranch", decisive: "release" },
      },
      binding: {
        timing: {
          phases: [
            { name: "hold", length: holdSeconds, fixed: true, event: false },
            {
              name: "release",
              length: { type: "operation", operation: { type: "input", name: "fall" } },
              fixed: true,
            },
            { name: "land", length: recover, fixed: true },
          ],
          names: { end: "arrive" },
        },
        operands: {
          fall: Flight.fall({ start: "release", end: "land" }),
          land: Flight.land({ time: "land", end: "end", feet: "both" }),
        },
      },
    };
  }

  /** A fixed ladder route between the floor and an upper landing. */
  export interface ILadderAccess {
    /** Select custom support sites on the ladder model. */
    holds?: IAutoMovieMotionHumanBaseClimbLadder["holds"];
    /** The fixed ladder with numbered rungs and a bar on each side. */
    ladder: string;

    /** Whole rungs below the landing, positive for ascent and negative for descent. */
    rungs: number;

    /** The fixed upper surface, whose direction agrees with the rung count. */
    landing: IAutoMovieMotionHumanClimbLadder.ILanding;

    /**
     * Seconds for the whole route.
     *
     * @exclusiveMinimum 0
     */
    seconds: number;
  }

  /** A climb between holds on a fixed ladder. */
  export interface ILadderClimb extends Omit<
    IAutoMovieMotionHumanBaseClimbLadder,
    "type" | "landing"
  > {
    /**
     * Seconds for the whole climb.
     *
     * @exclusiveMinimum 0
     */
    seconds: number;
  }

  /** A climb from ground to a tree branch or from the branch back to ground. */
  export interface ITreeClimb extends Omit<
    IAutoMovieMotionHumanBaseClimbBranches,
    "type"
  > {
    /**
     * Seconds for the whole climb.
     *
     * @exclusiveMinimum 0
     */
    seconds: number;
  }

  /**
   * Climb between the floor and a landing at the ladder's top.
   *
   * Enter standing before the ladder or on the landing. The hands take the
   * rungs, then the two rails at the top edge. The feet change supports one at
   * a time. The climb ends standing with both hands free.
   *
   * @param props The fixed ladder, the landing, the rungs and the seconds.
   * @returns The climb declaration with its `move<n>` arrivals.
   */
  export function climbLadderAccess({ ladder, rungs, landing, seconds, holds }: ILadderAccess): IPlay {
    return course("climbLadderAccess", { type: "ladder", ladder, rungs, landing, holds }, seconds);
  }

  /**
   * Climb a fixed ladder from the floor, or down from its entered holds.
   *
   * @param props The ladder, the rungs, the grips and the seconds.
   * @returns The climb declaration, which ends on the ladder or the floor.
   */
  export function climbLadder({ ladder, rungs, grips, seconds, holds }: ILadderClimb): IPlay {
    return course(
      "climbLadder",
      { type: "ladder", ladder, rungs, holds, ...(grips === undefined ? {} : { grips }) },
      seconds,
    );
  }

  /**
   * Climb a fixed tree along its branches to one of them, or to the ground.
   *
   * Enter standing on the ground, or with both feet on one branch to descend.
   *
   * @param props The tree, the destination and the seconds.
   * @returns The climb declaration, which ends on both feet.
   */
  export function climbTree({ tree, to, seconds }: ITreeClimb): IPlay {
    return course("climbTree", { type: "branches", tree, to }, seconds);
  }

  function course(
    name: string,
    route: IAutoMovieMotionHumanBase.IClimb["route"],
    seconds: number,
  ): IPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "climb", operation: "climb" },
        parts: [],
        policy: { decisive: "end" },
      },
      binding: {
        timing: {
          phases: [{ name: "climb", length: seconds, fixed: true, event: false }],
        },
        operands: {
          climb: Base.climb({ route, start: "start", end: "end" }),
        },
      },
    };
  }
}
