import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import type { IEntityReader } from "./IEntityReader";

/** Prepare an authored target whose values stay fixed across film seconds. */
export function prepareStillFrameTarget(fixed: IAutoMovieMotionFrameTarget.IEntity): () => IEntityReader {
  const reader: IEntityReader = {
    fixed,
    shape: fixed,
    at: (): IAutoMovieMotionFrameTarget.IEntity => fixed,
  };
  return (): IEntityReader => reader;
}
