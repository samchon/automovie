import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionTargetPoint,
  IAutoMovieMotionTargetShadow,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TARGET_DEFAULTS } from "../../compose/internal/HUMAN_TARGET_DEFAULTS";
import {
  prepareResolveHumanTarget,
} from "../../compose/internal/prepareResolveHumanTarget";
import { frameHumanSurface } from "../../authoring/internal/frameHumanSurface";
import {
  prepareFirstHumanBinding,
} from "../../authoring/internal/prepareFirstHumanBinding";
import { prepareHumanFramePosture } from "./prepareHumanFramePosture";
import {
  squareHumanFrameVector,
} from "../../authoring/internal/squareHumanFrameVector";
import type { IEntityStage } from "./IEntityStage";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import { NOWHERE } from "./NOWHERE";

/**
 * Bind the authored aim on the first read and resolve it on the film clock.
 * Project up into its tangent plane and use forward when that projection vanishes.
 */
export function prepareSurfacePatchAim(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionTargetPoint | IAutoMovieMotionTargetShadow,
): IEntityStage {
  const resolve = prepareFirstHumanBinding(() =>
    prepareResolveHumanTarget(context, target, HUMAN_TARGET_DEFAULTS.ahead),
  );
  const offset: number = context.offset;
  return (binding: IEntityBinding): IEntityReader => {
    const read = prepareHumanFramePosture(context, binding.before);
    return {
      shape: { type: "world", transform: NOWHERE },
      at: (film, input) => {
        const aim: IAutoMovieMotionHumanTarget.IPlace = resolve()(
          film,
          read(film - offset, input),
        );
        const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          aim.normal,
        );
        const rise: IAutoMovieVector3 = squareHumanFrameVector(
          { x: 0, y: 1, z: 0 },
          normal,
        );
        const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.length(rise) > 1e-6
            ? rise
            : squareHumanFrameVector({ x: 0, y: 0, z: 1 }, normal),
        );
        return {
          type: "world",
          transform: frameHumanSurface(aim.point, normal, tangent),
        };
      },
    };
  };
}
