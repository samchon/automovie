import type { IAutoMovieDrawnMouth } from "@automovie/interface";

import { readDrawnDialogueMouths } from "../dialogue-audio/readDrawnDialogueMouths";
import type { IDrawPlacement } from "./IDrawPlacement";

/** The mouths read for the drawn second, or undefined without `speak`. */
export function readDrawPlacementMouths(
  placement: IDrawPlacement,
): IAutoMovieDrawnMouth[] | undefined {
  return placement.spoken === null
    ? undefined
    : readDrawnDialogueMouths(placement.spoken);
}
