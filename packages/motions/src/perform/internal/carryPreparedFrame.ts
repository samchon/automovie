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
  input: string | undefined,
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return input === undefined
    ? frame
    : AutoMovieEngineRigidTransform.compose(
        props.inputs[input]!.transform,
        frame,
      );
}
