import type { ILooseBeside } from "./ILooseBeside";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseLagged } from "./ILooseLagged";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { keepOut } from "./keepOut";
import { sampleState } from "./sampleState";

/**
 * Let everything follow what carries it over one frame.
 *
 * Each point comes back to where it would hang without swinging over, at its distance from the next one on the way to what
 * holds it. Behind that it goes out of the solids.
 *
 * @param pairs The points with the solids that they meet.
 * @param swung Where all points come without solids, as `swingLag` tells it.
 * @param beside What it shares with the search beside solids. Absent where nobody searches.
 * @reference [three-vrm](https://github.com/pixiv/three-vrm): the spring bone, one pass from the root outwards that turns
 *   each bone toward its rest, keeps its length and pushes it out of colliders
 */
export function lagFrame(
  one: ILooseCase,
  span: ILooseSpan,
  lag: ILooseLag,
  pairs: readonly ILoosePair[],
  from: ILooseState,
  start: number,
  end: number,
  swung: ILooseLagged,
  beside?: ILooseBeside,
): ILooseFrame {
  const within: number = beside?.within ?? end - start;
  const { begun, places: free } = swung;
  const places: Float64Array = swung.places.slice();
  const speeds: Float64Array = swung.speeds.slice();
  const { marks, depth } = keepOut(one, pairs, places, end, from.marks, beside);
  for (const { point } of lag.points)
    for (let at: number = 3 * point; at < 3 * point + 3; ++at)
      speeds[at]! += (places[at]! - free[at]!) / within;
  const state: ILooseState = {
    ...from,
    places,
    speeds,
    marks,
    before: places,
    past: speeds,
    rest: places,
    step: 0,
    since: end,
  };
  return {
    start,
    end,
    count: 1,
    states: [
      sampleState(one, begun, start, "right"),
      sampleState(one, state, end, "left"),
    ],
    steps: [],
    cases: [],
    cuts: [],
    growth: null,
    one,
    state,
    span,
    depth,
    fault: null,
  };
}
