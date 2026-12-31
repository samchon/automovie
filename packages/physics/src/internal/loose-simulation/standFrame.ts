import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseSample } from "./ILooseSample";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { sampleState } from "./sampleState";

/** Let everything stand as it is for a stretch of time that is not computed. */
export function standFrame(
  one: ILooseCase,
  span: ILooseSpan,
  state: ILooseState,
  start: number,
  end: number,
): ILooseFrame {
  const still: ILooseSample = {
    ...sampleState(one, state, start, "right"),
    swings: new Float64Array(state.turns.length),
  };
  return {
    start,
    end,
    count: 1,
    stopped: true,
    states: [still, { ...still, second: end }],
    steps: [],
    cases: [],
    cuts: [],
    growth: null,
    one,
    state,
    span,
    depth: 0,
    fault: null,
  };
}
