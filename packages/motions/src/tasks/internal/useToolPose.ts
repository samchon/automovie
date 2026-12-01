import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanToolWork,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IToolWork } from "../../compose/tool/IToolWork";
import { TOOL_SLOPES } from "../../compose/tool/TOOL_SLOPES";

/*
 * The hand's working pose on the tool for the work's kind: the arm's bend
 * solved to the grip with the tool held toward the work (`posed`), forward for
 * a hammer or a screwdriver, downward for stirring, and along the stroke for a
 * saw.
 *
 * Part of `the tool planner`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `pose`.
 */
export function useToolPose(
  prepared: useToolPose.IPrepared,
): IToolWork {
  const { kind, posed, forward, down, up, strain }: useToolPose.IPrepared =
    prepared;
  switch (kind) {
    case "hammer":
    case "screwdriver":
      return posed(forward);
    case "stir":
      return posed(down);
    case "saw": {
      const poses: IToolWork[] = TOOL_SLOPES.map(
        (degrees: number): IToolWork => {
          const slope: number = (degrees * Math.PI) / 180;
          return posed(
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.scale(forward, Math.cos(slope)),
              AutoMovieEngineVector3.scale(up, Math.sin(slope)),
            ),
          );
        },
      );
      return poses
        .map((pose: IToolWork): IStrained => ({ pose, strain: strain(pose) }))
        .reduce(
          (least: IStrained, candidate: IStrained): IStrained =>
            candidate.strain < least.strain ? candidate : least,
        ).pose;
    }
  }
}

/*
 * A candidate pose and the arm's strain on it.
 */
interface IStrained {
  pose: IToolWork;
  strain: number;
}

/*
 * The `pose` of `the tool planner`, built from what that plan prepared.
 */
export namespace useToolPose {
  /*
   * What `the tool planner` prepared for its `pose`.
   */
  export interface IPrepared {
    /*
     * The `kind` `the tool planner` prepared.
     */
    kind: IAutoMovieMotionHumanToolWork.Kind;

    /*
     * The `posed` `the tool planner` prepared.
     */
    posed: (axis: IAutoMovieVector3) => IToolWork;

    /*
     * The `forward` `the tool planner` prepared.
     */
    forward: IAutoMovieVector3;

    /*
     * The `down` `the tool planner` prepared.
     */
    down: IAutoMovieVector3;

    /*
     * The `up` `the tool planner` prepared.
     */
    up: IAutoMovieVector3;

    /*
     * The arm's strain on the unchanged entry trunk at a candidate saw pose.
     */
    strain: (pose: IToolWork) => number;
  }
}
