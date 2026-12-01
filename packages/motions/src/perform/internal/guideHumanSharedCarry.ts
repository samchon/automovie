import type { IAutoMovieMotionHumanSharedCarry } from "@automovie/interface";

import type { IHumanCustody } from "./IHumanCustody";

/*
 * The shared carry that guides a prop at a film second, of its episodes in film
 * order. The first closure itself still reads the preceding carrier. After
 * release, a later ordinary custody operation supersedes the settled shared
 * path.
 */
export function guideHumanSharedCarry(
  episodes: readonly IAutoMovieMotionHumanSharedCarry.IPreparedEpisode[],
  seconds: number,
  custody: IHumanCustody,
): IAutoMovieMotionHumanSharedCarry.IPreparedEpisode | undefined {
  for (let i: number = episodes.length - 1; i >= 0; --i) {
    const episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode =
      episodes[i]!;
    if (episode.from >= seconds) continue;
    return seconds <= episode.to ||
      (custody.since < episode.to &&
        (custody.active === undefined || custody.active.from < episode.to))
      ? episode
      : undefined;
  }
  return undefined;
}
