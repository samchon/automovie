import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanToolWork,
  IAutoMovieMotionHumanUseTool,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { ToolCycleData } from "../../compose/tool/ToolCycleData";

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
): ToolCycleData.IWork {
  const {
    kind,
    posed,
    forward,
    down,
    body,
    context,
    side,
    up,
    strain,
  }: useToolPose.IPrepared = prepared;
  return ((): ToolCycleData.IWork => {
    switch (kind) {
      case "hammer":
      case "screwdriver":
        return posed(forward);
      case "stir":
        return posed(down);
      case "saw": {
        const bends: ReturnType<typeof AutoMovieMotionHumanBend.prepare> =
          AutoMovieMotionHumanBend.prepare({
            body,
            posture: context.entry.posture,
            side,
          });
        const poses: ToolCycleData.IWork[] = ToolCycleData.SLOPES.map(
          (degrees: number): ToolCycleData.IWork => {
            const slope: number = (degrees * Math.PI) / 180;
            return posed(
              AutoMovieEngineVector3.subtract(
                AutoMovieEngineVector3.scale(forward, Math.cos(slope)),
                AutoMovieEngineVector3.scale(up, Math.sin(slope)),
              ),
            );
          },
        );
        const strains: number[] = poses.map(
          (candidate: ToolCycleData.IWork): number => strain(candidate, bends),
        );
        return poses[strains.indexOf(Math.min(...strains))]!;
      }
    }
  })();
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
    posed: (axis: IAutoMovieVector3) => ToolCycleData.IWork;

    /*
     * The `forward` `the tool planner` prepared.
     */
    forward: IAutoMovieVector3;

    /*
     * The `down` `the tool planner` prepared.
     */
    down: IAutoMovieVector3;

    /*
     * The `body` `the tool planner` prepared.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The `context` `the tool planner` prepared.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanUseTool.IParams>;

    /*
     * The `side` `the tool planner` prepared.
     */
    side: AutoMovieHumanSide;

    /*
     * The `up` `the tool planner` prepared.
     */
    up: IAutoMovieVector3;

    /*
     * The `strain` `the tool planner` prepared.
     */
    strain: (
      pose: ToolCycleData.IWork,
      bends: ReturnType<typeof AutoMovieMotionHumanBend.prepare>,
    ) => number;
  }
}
