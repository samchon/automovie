import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseTies } from "./ILooseTies";
import { readPose } from "./readPose";

/**
 * Give what the ties of each body do at a second, from what they did before.
 *
 * A coordinate may miss a range by the tolerance and still counts as in it. What did not change is given back as it
 * was, so that whoever compares sees it at once.
 *
 * @param before What they did a step before, or `null` at the begin, where whatever is met engages.
 * @param turns Radians and metres of all loose coordinates at that second.
 */
export function followTies(
  { poses, distance, angle }: Pick<ILooseCase, "poses" | "distance" | "angle">,
  before: readonly ILooseTies[] | null,
  turns: Float64Array,
  second: number,
): readonly ILooseTies[] {
  return poses.map((pose, number): ILooseTies => {
    const last: ILooseTies | null = before?.[number] ?? null;
    if (last?.rig === pose.rig) return last;
    const states: readonly AutoMovieGeometryRigRoomOperations.ITieState[] = AutoMovieGeometryRigRoomOperations.carryTies(
      pose.rig,
      last?.states ?? null,
      readPose(pose, turns, second),
      pose.rig.coordinates.map(
        ({ unit }, coordinate) => (unit === "deg" ? angle : distance) / pose.units[coordinate],
      ),
    );
    return last && states.every(
      ({ engaged, at, caught }, tie) => engaged === last.states[tie].engaged && at === last.states[tie].at && caught === last.states[tie].caught,
    )
      ? last
      : { states, rig: AutoMovieGeometryRigRoomOperations.engageTies(pose.rig, states) };
  });
}
