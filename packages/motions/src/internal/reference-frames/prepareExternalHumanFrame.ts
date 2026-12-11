import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanFrameReader } from "./IHumanFrameReader";
import { isHumanWorldFrameTree as isWorldTree } from "./isHumanWorldFrameTree";
import { prepareFirstHumanBinding } from "./prepareFirstHumanBinding";
import { prepareHumanFrame } from "./prepareHumanFrame";

/**
 * A frame read without the action's evolving posture. Named providers are
 * first bound at a requested second, and stay bound for this reader.
 */
export function prepareExternalHumanFrame(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  delay?: number,
): IHumanFrameReader {
  const read: () => IHumanFrameReader = prepareFirstHumanBinding(
    (): IHumanFrameReader => prepareHumanFrame(context, target, delay)(),
  );
  if (isWorldTree(target)) return read();
  return {
    at: (t: number): IAutoMovieRigidTransform => read().at(t),
    atResult: (t: number): ReturnType<IHumanFrameReader["atResult"]> =>
      read().atResult(t),
    sample: (t: number): IAutoMovieMotionFrameSample => read().sample(t),
    sampleResult: (t: number): ReturnType<IHumanFrameReader["sampleResult"]> =>
      read().sampleResult(t),
  };
}
