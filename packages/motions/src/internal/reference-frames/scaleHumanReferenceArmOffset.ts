import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { measureHumanReferenceDistance } from "./measureHumanReferenceDistance";

/** Scale a landmark by arm length and orient its lateral coordinate outward. */
export function scaleHumanReferenceArmOffset(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  share: IAutoMovieVector3,
  radius: number = 0,
): IAutoMovieVector3 {
  const offset: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    share,
    measureHumanReferenceDistance(context, "arm", 1),
  );
  const outward: number = offset.x + radius;
  return { ...offset, x: side === "left" ? outward : -outward };
}
