import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IToolWork } from "./IToolWork";
import { TOOL_SLOPES } from "./TOOL_SLOPES";
import type { IToolPoseChoice } from "./use-tool-pose/IToolPoseChoice";
import type { ISawPoseChoice } from "./use-tool-pose/ISawPoseChoice";
import type { IToolPoseInput } from "./use-tool-pose/IToolPoseInput";

/**
 * The hand's working pose on the tool for the work's kind: the arm's bend
 * solved to the grip with the tool held toward the work (`posed`), forward for
 * a hammer or a screwdriver, downward for stirring, and along the stroke for a
 * saw.
 *
 * Part of `the tool planner`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The working pose and, for a saw, its fitted bend.
 */
export function useToolPose(
  prepared: IToolPoseInput,
): IToolPoseChoice {
  const { kind, posed, forward, down, up, fit }: IToolPoseInput =
    prepared;
  switch (kind) {
    case "hammer":
    case "screwdriver":
      return { pose: posed(forward) };
    case "stir":
      return { pose: posed(down) };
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
        .map((pose: IToolWork): ISawPoseChoice => ({ pose, fit: fit(pose) }))
        .reduce(
          (least: ISawPoseChoice, candidate: ISawPoseChoice): ISawPoseChoice =>
            candidate.fit.strain < least.fit.strain ? candidate : least,
        );
    }
  }
}
