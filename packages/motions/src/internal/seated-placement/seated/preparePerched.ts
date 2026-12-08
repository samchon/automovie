import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { OFF_FLOOR as SEATED_OFF_FLOOR } from "./OFF_FLOOR";
import { RATIO as SEATED_RATIO } from "./RATIO";
import { popliteal as seatedPopliteal } from "./popliteal";

/**
 * Whether a seated entry sits on a high seat with a foot off the floor, as a
 * bar stool or a saddle is sat on: the socket stands above the band and a
 * foot is unplanted or its ankle stands more than half the thigh's radius
 * above its standing height over the floor.
 * Parameter body: The body.
 * Returns: From the seated entry, its seat socket (world metres) and the
 * floor's height under the feet (world metres), whether the body is perched,
 * so it gets off rather than rising or edging over its feet.
 */
export function preparePerched(
  body: IAutoMovieMotionHumanBody,
): (
  entry: IAutoMovieMotionHumanEntryState,
  socket: IAutoMovieVector3,
  under: number,
) => boolean {
  const height: number = seatedPopliteal(body);
  const ankleHeight: number = body.measure.ankleHeight;
  const off: number = SEATED_OFF_FLOOR * body.measure.thighRadius;
  return (
    entry: IAutoMovieMotionHumanEntryState,
    socket: IAutoMovieVector3,
    under: number,
  ): boolean =>
    (socket.y - under) / height > SEATED_RATIO[1] &&
    (!entry.feet.left.planted ||
      entry.feet.left.ankle.y > under + ankleHeight + off ||
      !entry.feet.right.planted ||
      entry.feet.right.ankle.y > under + ankleHeight + off);
}
