import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import type { HumanPostureAt } from "../../authoring/internal/HumanPostureAt";
import type { IEntityStage } from "./IEntityStage";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";

/** Apply an authored rigid offset to the fixed, shaped and timed forms of its base. */
export function prepareOffsetFrameTarget(
  target: Extract<IAutoMovieMotionFrameTarget, { type: "offset" }>,
  of: IEntityStage,
): IEntityStage {
  return (binding: IEntityBinding): IEntityReader => {
    const base: IEntityReader = of(binding);
    return {
      ...(base.fixed === undefined
        ? {}
        : { fixed: { ...target, of: base.fixed } }),
      shape: { ...target, of: base.shape },
      at: (
        film: number,
        input?: HumanPostureAt,
      ): IAutoMovieMotionFrameTarget.IEntity => ({
        ...target,
        of: base.at(film, input),
      }),
    };
  };
}
