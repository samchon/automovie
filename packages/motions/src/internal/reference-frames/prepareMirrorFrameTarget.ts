import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import type { HumanPostureAt } from "../../authoring/internal/HumanPostureAt";
import type { IEntityStage } from "./IEntityStage";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";

/** Mirror the prepared base and plane without rebinding either reader per sample. */
export function prepareMirrorFrameTarget(
  target: Extract<IAutoMovieMotionFrameTarget, { type: "mirror" }>,
  of: IEntityStage,
  plane: IEntityStage,
): IEntityStage {
  return (binding: IEntityBinding): IEntityReader => {
    const base: IEntityReader = of(binding);
    const glass: IEntityReader = plane(binding);
    return {
      ...(base.fixed === undefined || glass.fixed === undefined
        ? {}
        : { fixed: { ...target, of: base.fixed, plane: glass.fixed } }),
      shape: { ...target, of: base.shape, plane: glass.shape },
      at: (
        film: number,
        input?: HumanPostureAt,
      ): IAutoMovieMotionFrameTarget.IEntity => ({
        ...target,
        of: base.at(film, input),
        plane: glass.at(film, input),
      }),
    };
  };
}
