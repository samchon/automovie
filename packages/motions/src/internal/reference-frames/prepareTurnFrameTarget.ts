import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import type { HumanPostureAt } from "../../authoring/internal/HumanPostureAt";
import type { IEntityStage } from "./IEntityStage";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";

/** Turn the base using the two bound direction readers at the same film second. */
export function prepareTurnFrameTarget(
  target: Extract<IAutoMovieMotionFrameTarget, { type: "turn" }>,
  of: IEntityStage,
  from: IEntityStage,
  to: IEntityStage,
): IEntityStage {
  return (binding: IEntityBinding): IEntityReader => {
    const base: IEntityReader = of(binding);
    const tail: IEntityReader = from(binding);
    const head: IEntityReader = to(binding);
    return {
      ...(base.fixed === undefined ||
      tail.fixed === undefined ||
      head.fixed === undefined
        ? {}
        : {
            fixed: {
              ...target,
              of: base.fixed,
              from: tail.fixed,
              to: head.fixed,
            },
          }),
      shape: {
        ...target,
        of: base.shape,
        from: tail.shape,
        to: head.shape,
      },
      at: (
        film: number,
        input?: HumanPostureAt,
      ): IAutoMovieMotionFrameTarget.IEntity => ({
        ...target,
        of: base.at(film, input),
        from: tail.at(film, input),
        to: head.at(film, input),
      }),
    };
  };
}
