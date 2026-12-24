import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** List the seconds at which a movement or a curve may change its cubic. */
export function listFrameSeconds(
  source: AutoMoviePhysicsInfluencePreparing.IFrame | AutoMoviePhysicsInfluencePreparing.IMove | IAutoMovieStagedCurve | null,
): number[] {
  if (!source) return [];
  if ("times" in source) {
    const { times, repeats } = source;
    const period: number = times[times.length - 1] - times[0];
    return Array.from({ length: repeats?.count ?? 1 }, (_, pass) => Array.from(times, (
      time,
    ) => time + pass * period)).flat();
  }
  if ("type" in source)
    return source.type === "moves" ? listFrameSeconds(source.move) : source.type === "made" ? source.members.flatMap((
      { frame },
    ) => listFrameSeconds(frame)) : [];
  return [
    ...listFrameSeconds(source.place),
    ...listFrameSeconds(source.attitude),
  ];
}
