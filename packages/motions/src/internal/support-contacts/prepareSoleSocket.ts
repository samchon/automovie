import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAimed } from "./IAimed";
import type { ISupportContactForm } from "./ISupportContactForm";
import type { Region } from "./Region";

/**
 * The canonical sole socket stays on the same datum at the fitted keys and
 * in point-only reads for the retained leg.
 */
export function prepareSoleSocket(
  socket: Region,
  outward: IAutoMovieVector3 | undefined,
): (aimed: IAimed) => ISupportContactForm {
  const world: IAutoMovieVector3 | undefined =
    outward === undefined
      ? undefined
      : AutoMovieEngineVector3.scale(outward, -1);
  return ({ point, axes }: IAimed): ISupportContactForm => ({
    target: {
      bone: socket.bone,
      point: socket.point,
      goal: point,
      axes,
      ...(world === undefined ? {} : { normal: { local: socket.normal, world } }),
    },
  });
}
