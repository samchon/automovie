import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";

/**
 * An input's frame as the evaluator reads it at a second.
 */
export function prepareCarried(
  context: IAutoMovieMotionHumanActionContext,
  { target, delay }: IAutoMovieMotionHumanPreparedInput,
): (t: number) => IAutoMovieRigidTransform {
  const late: number = delay ?? 0;
  const frame: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target });
  return (t: number): IAutoMovieRigidTransform => frame(t - late);
}
