import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
} from "@automovie/interface";

import type { IEntityStage } from "./IEntityStage";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";

/** Project the prepared shape or aim, with a second target only for a nearest point. */
export function prepareSurfacePatchFrameTarget(
  placement: Extract<IAutoMovieMotionFrameTarget, { type: "surfacePatch" }>["placement"],
  of: IEntityStage,
  toward: IEntityStage | undefined,
): IEntityStage {
  function patch(
    base: IAutoMovieMotionFrameTarget.IEntity,
    point: IAutoMovieMotionFrameTarget.IEntity | undefined,
  ): IAutoMovieMotionFrameTargetSurfacePatch<IAutoMovieMotionFrameTarget.IEntity> {
    return {
      type: "surfacePatch",
      of: base,
      placement:
        placement.type === "offset"
          ? placement
          : { ...placement, toward: point! },
    };
  }
  return (binding: IEntityBinding): IEntityReader => {
    const base: IEntityReader = of(binding);
    const point: IEntityReader | undefined = toward?.(binding);
    return {
      ...(base.fixed === undefined ||
      (point !== undefined && point.fixed === undefined)
        ? {}
        : { fixed: patch(base.fixed, point?.fixed) }),
      shape: patch(base.shape, point?.shape),
      at: (film, input) =>
        patch(base.at(film, input), point?.at(film, input)),
    };
  };
}
