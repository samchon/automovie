import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A frame carried from its live input into the world; itself when it has none.
 */
export function prepareCarryPreparedFrame(
  source: number | undefined,
): (
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  frame: IAutoMovieRigidTransform,
) => IAutoMovieRigidTransform {
  return (
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform =>
    source === undefined
      ? frame
      : AutoMovieCoreRigidTransform.prepareCompose(
          inputs[source]!.transform,
        )(frame);
}
