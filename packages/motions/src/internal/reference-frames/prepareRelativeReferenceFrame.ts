import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareReferenceFrameAt } from "./prepareReferenceFrameAt";

/** Express one prepared target in another target's frame at the same action second. */
export function prepareRelativeReferenceFrame(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanFrame.IRelative, "target" | "in">,
): (t: number) => IAutoMovieRigidTransform {
  const target: (t: number) => IAutoMovieRigidTransform = prepareReferenceFrameAt(
    context,
    {
      target: props.target,
    },
  );
  const base: (t: number) => IAutoMovieRigidTransform = prepareReferenceFrameAt(
    context,
    {
      target: props.in,
    },
  );
  return (t: number): IAutoMovieRigidTransform => {
    const of: IAutoMovieRigidTransform = target(t);
    return AutoMovieEngineRigidTransform.prepareRelative(base(t))(of);
  };
}
