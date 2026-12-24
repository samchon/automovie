import { STATE } from "../free-flight/STATE";
import type { ILooseSweep } from "./ILooseSweep";

/** Read the way from the centre of mass of a rigid body to a place. Without a body it is none. */
export function armOf(
  { states }: Pick<ILooseSweep, "states">,
  rigid: number,
  place: readonly number[],
): readonly [number, number, number] {
  return rigid < 0
    ? [0, 0, 0]
    : [
        place[0] - states[STATE * rigid],
        place[1] - states[STATE * rigid + 1],
        place[2] - states[STATE * rigid + 2],
      ];
}
