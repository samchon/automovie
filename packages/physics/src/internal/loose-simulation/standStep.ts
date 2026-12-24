import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import { readTies } from "./readTies";
import { stopState } from "./stopState";

/** Let everything stand for a step that has no answer. Only what something leads goes with it. */
export function standStep(
  one: ILooseCase,
  from: ILooseState,
  second: number,
  end: number,
): ILooseStep {
  const places: Float64Array = from.places.slice();
  readTies(one, end, "left", places, null);
  return {
    second: end,
    length: end - second,
    state: stopState(one, { ...from, places }, end),
    touches: [],
    laps: [],
    unlapped: [],
    hits: [],
    strikes: [],
    loads: [],
    pushes: [],
    changed: true,
    error: 0,
    way: 0,
    depth: 0,
    parted: [],
    dropped: [],
    snapped: [],
    loosened: [],
    freed: [],
  };
}
