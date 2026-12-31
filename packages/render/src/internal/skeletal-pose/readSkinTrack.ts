import type {
  AutoMovieCompilerSide,
  IAutoMovieSkinTrack,
} from "@automovie/interface";

import type { ISkinWriter } from "./ISkinWriter";
import { locateSkinKey } from "./locateSkinKey";

/**
 * Find the surfaces of a track that a second lies between, with their shares.
 *
 * Before the first key and behind the last one the nearest key holds. Where two keys stand at
 * one second the surface jumps, and the side tells which of them is read.
 */
export function readSkinTrack(
  track: IAutoMovieSkinTrack,
  second: number,
  side: AutoMovieCompilerSide,
): readonly ISkinWriter.IShare[] {
  const { keys } = track;
  const index: number = locateSkinKey(track, second, side);
  if (index >= 0) return [{ surface: keys[index]!.surface, weight: 1 }];
  const low: number = -1 - index;
  const to: IAutoMovieSkinTrack.IKey =
    low < keys.length ? keys[low]! : keys[keys.length - 1]!;
  const from: IAutoMovieSkinTrack.IKey =
    low > 0 && low < keys.length ? keys[low - 1]! : to;
  const share: number = from === to
    ? 1
    : (second - from.second) / (to.second - from.second);
  return [
    { surface: from.surface, weight: 1 - share },
    { surface: to.surface, weight: share },
  ];
}
