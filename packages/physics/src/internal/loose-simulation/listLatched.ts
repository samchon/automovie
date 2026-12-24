import type { ILooseCase } from "./ILooseCase";
import { readPose } from "./readPose";

/**
 * List the loose coordinates that keep their value from a second on.
 *
 * Whether another coordinate frees one is read at the begin of a step. Within the step nothing
 * switches, so its rounds have one system.
 *
 * @param turns Radians and metres of all loose coordinates at that second.
 */
export function listLatched(
  { poses, latches, locks }: Pick<ILooseCase, "poses" | "latches" | "locks">,
  turns: Float64Array,
  second: number,
): ReadonlySet<number> {
  return new Set([
    ...locks.flatMap(({ number, during }) => (during.start <= second && second < during.end ? [number] : [])),
    ...latches.flatMap(({ pose, number, by, least, most }) => {
      const value: number = readPose(poses[pose], turns, second)[by];
      return value < least || value > most ? [number] : [];
    }),
  ]);
}
