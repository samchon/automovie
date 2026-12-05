import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IStrikingClearanceSample } from "./IStrikingClearanceSample";

/** Keep the shortest permitted clearance across the sampled points. */
export function readStrikingClearance(
  samples: readonly IStrikingClearanceSample[],
  gap: (point: IAutoMovieVector3, radius: number, distance: number) => number,
  limit: number,
): number {
  let room: number = limit;
  for (const { point, radius } of samples) {
    if (gap(point, radius, room) > 0) continue;
    if (gap(point, radius, 0) <= 0) return 0;
    room = AutoMovieEngineMath.bracketedBisection(
      (distance: number): boolean => gap(point, radius, distance) <= 0,
      room,
      0,
      room / 2 ** HALVINGS,
    );
  }
  return room;
}

const HALVINGS: number = 14;
