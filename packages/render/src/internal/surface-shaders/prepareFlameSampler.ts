import { AutoMovieEngineFlame } from "@automovie/engine";
import type { IAutoMovieFlameCue } from "@automovie/interface";

import { sameFlameSize } from "./sameFlameSize";

/** Reuse the mounted shape while the borrowed cue carries its build values. */
export function prepareFlameSampler(
  cue: IAutoMovieFlameCue,
): (
  current: IAutoMovieFlameCue,
  seconds: number,
) => AutoMovieEngineFlame.ISampleAutoMovieFlameResult {
  const seed: number = cue.seed;
  const authored: IAutoMovieFlameCue["size"] = cue.size;
  const size: IAutoMovieFlameCue["size"] =
    authored.kind === "small"
      ? { kind: "small", height: authored.height, radius: authored.radius }
      : authored.kind === "open"
        ? {
            kind: "open",
            diameter: authored.diameter,
            heatRelease: authored.heatRelease,
          }
        : { kind: "ember", radius: authored.radius };
  const sample: ReturnType<typeof AutoMovieEngineFlame.prepareSampleAutoMovieFlame> =
    AutoMovieEngineFlame.prepareSampleAutoMovieFlame({ seed, size });
  return (current, seconds): AutoMovieEngineFlame.ISampleAutoMovieFlameResult =>
    seed === current.seed && sameFlameSize(size, current.size)
      ? sample(seconds)
      : AutoMovieEngineFlame.sampleAutoMovieFlame(current, seconds);
}
