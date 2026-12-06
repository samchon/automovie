import type { IHumanTracePathSpan } from "../IHumanTracePathSpan";

export interface IHumanTraceBeatClock {
  beats: {
    times: readonly number[];
    stops: readonly number[];
    surfaces: readonly IHumanTracePathSpan[];
  };
}
