import type { AutoMovieRecoveryHumanPhotoSource } from "@automovie/interface";

/** A reading's source: `corrected` when a person placed either input. */
export function combineRecoveryHumanPhotoSource(
  first: AutoMovieRecoveryHumanPhotoSource,
  second: AutoMovieRecoveryHumanPhotoSource,
): AutoMovieRecoveryHumanPhotoSource {
  return first === "corrected" || second === "corrected"
    ? "corrected"
    : "detected";
}
