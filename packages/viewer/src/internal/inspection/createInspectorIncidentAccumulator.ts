import type { IInspectorIncidentAccumulator } from "./IInspectorIncidentAccumulator";

/** Create an empty accumulator for incidents in report order. */
export function createInspectorIncidentAccumulator(): IInspectorIncidentAccumulator {
  return {
    count: 0,
    first: undefined,
    last: undefined,
    source: undefined,
    sourceToken: undefined,
    groups: new Map(),
    items: [],
  };
}
