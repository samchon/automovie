import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareExternalHumanFrame } from "./prepareExternalHumanFrame";

/** Prepare a reference-frame read, preserving a fixed world's authored transform. */
export function prepareReferenceFrameAt(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanFrame.IAt, "target" | "delay">,
): (t: number) => IAutoMovieRigidTransform {
  const target: IAutoMovieMotionFrameTarget = props.target;
  if (target.type === "world")
    return (): IAutoMovieRigidTransform => target.transform;
  return prepareExternalHumanFrame(context, target, props.delay).at;
}
