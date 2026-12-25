import type {
  AutoMovieCompilerSide,
  IAutoMovieSkinTrack,
} from "@automovie/interface";

import type { ISkinWriter } from "./ISkinWriter";

/**
 * Find the surfaces of a track that a second lies between, with their shares.
 *
 * Before the first key and behind the last one the nearest key holds. Where two keys stand at
 * one second the surface jumps, and the side tells which of them is read.
 */
export function readSkinTrack(
  { keys }: IAutoMovieSkinTrack,
  second: number,
  side: AutoMovieCompilerSide,
): readonly ISkinWriter.IShare[] {
  const behind: number = keys.findIndex((key) =>
    side === "left" ? key.second >= second : key.second > second,
  );
  const to: IAutoMovieSkinTrack.IKey = keys.at(behind)!;
  const from: IAutoMovieSkinTrack.IKey = behind > 0 ? keys[behind - 1]! : to;
  const share: number = from === to ? 1 : (second - from.second) / (to.second - from.second);
  return [
    { surface: from.surface, weight: 1 - share },
    { surface: to.surface, weight: share },
  ];
}
