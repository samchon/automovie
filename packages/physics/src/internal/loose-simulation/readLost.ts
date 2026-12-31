import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCase } from "./ILooseCase";
import { readStartStates } from "./readStartStates";

/**
 * Read which joints came off before a request begins, with the values that
 * their coordinates keep in radians and metres.
 *
 * @returns The values by the number of the joint.
 */
export function readLost(
  { rigids, joints }: Pick<ILooseCase, "rigids" | "joints">,
  start: AutoMoviePhysicsLooseSimulation.IProps["start"],
): ReadonlyMap<number, readonly number[]> {
  const lost: Map<number, readonly number[]> = new Map();
  const states = readStartStates(start);
  if (!states) return lost;
  const radians: number = AutoMovieGeometryMath.radians(1);
  for (const { part, parted } of states)
    for (const { link, values } of parted ?? []) {
      const number: number = joints.findIndex(
        ({ child }) =>
          rigids[child].body === part.body && rigids[child].link === link,
      );
      if (number < 0) continue;
      lost.set(
        number,
        joints[number].freedoms.map(({ turns, rest }, k) => {
          const value: number | undefined = values[k];
          return value === undefined ? rest : turns ? radians * value : value;
        }),
      );
    }
  return lost;
}
