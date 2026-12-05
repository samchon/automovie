import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanToolWork,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IToolWork } from "./IToolWork";
import { TOOL_SLOPES } from "./TOOL_SLOPES";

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

interface IToolPoseChoice {
  pose: IToolWork;
  fit?: ISawPoseFit;
}

interface ISawPoseChoice extends IToolPoseChoice {
  fit: ISawPoseFit;
}

/** The bend and score for a wrist goal on the fixed entry trunk. */
interface ISawPoseFit {
  point: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  bend: IAutoMovieVector3;
  strain: number;
}

/** Prepared inputs for comparing tool poses on the entry trunk. */
interface IToolPoseInput {
  /**
   * The `kind` `the tool planner` prepared.
   */
  kind: IAutoMovieMotionHumanToolWork.Kind;

  /**
   * The `posed` `the tool planner` prepared.
   */
  posed: (axis: IAutoMovieVector3) => IToolWork;

  /**
   * The `forward` `the tool planner` prepared.
   */
  forward: IAutoMovieVector3;

  /**
   * The `down` `the tool planner` prepared.
   */
  down: IAutoMovieVector3;

  /**
   * The `up` `the tool planner` prepared.
   */
  up: IAutoMovieVector3;

  /**
   * Fit and score a saw pose on the unchanged entry trunk.
   */
  fit: (pose: IToolWork) => ISawPoseFit;
}
