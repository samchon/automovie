import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanPathKey } from "./IHumanPathKey";

/**
 * A rigid path's keys, at rest at the authored stops and both ends.
 */
export function prepareKeyHumanPath(
  path: (t: number) => IAutoMovieRigidTransform,
  stops: readonly number[] = [],
): (times: readonly number[]) => IHumanPathKey[] {
  const stopped: ReadonlySet<number> = new Set(stops);
  return (times: readonly number[]): IHumanPathKey[] =>
    times.map((time: number, i: number): IHumanPathKey => {
      const read: IAutoMovieRigidTransform = path(time);
      return {
        type:
          i === 0 || i === times.length - 1 || stopped.has(time)
            ? "stop"
            : "pass",
        time,
        point: read.position,
        rotation: read.rotation,
      };
    });
}
