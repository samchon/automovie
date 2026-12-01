import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * A frame carried from its live input into the world; itself when it has none.
 */
export function carryPreparedFrame(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  source: number | undefined,
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return source === undefined
    ? frame
    : AutoMovieEngineRigidTransform.compose(
        props.inputs[source]!.transform,
        frame,
      );
}
