import type { IAutoMovieDialogueMouthTrack } from "@automovie/interface";

import { createDialogueMouthRecord } from "../dialogue-audio/createDialogueMouthRecord";
import type { IDrawPlacement } from "./IDrawPlacement";

/**
 * Hand a subject with `speak` the mouths of `track`, recording what it reads;
 * a subject without `speak` keeps no record.
 */
export function speakDrawPlacement(
  placement: IDrawPlacement,
  track: IAutoMovieDialogueMouthTrack,
): void {
  if (placement.scene.speak === undefined) return;
  // New mouths make the standing placement's record stale.
  placement.settled = null;
  placement.spoken = createDialogueMouthRecord(track);
  placement.scene.speak(placement.spoken.mouths);
}
