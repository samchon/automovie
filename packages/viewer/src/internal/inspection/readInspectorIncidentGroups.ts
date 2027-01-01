import type { IInspectorIncidentAccumulator } from "./IInspectorIncidentAccumulator";
import type { IInspectorIncidentGroup } from "./IInspectorIncidentGroup";

/** Read the accumulated groups, the finding reported last first and visits newest first. */
export function readInspectorIncidentGroups(
  state: IInspectorIncidentAccumulator,
): IInspectorIncidentGroup[] {
  const result: IInspectorIncidentGroup[] = [];
  for (const { id, finding, visits } of [...state.groups.values()].reverse())
    result.push({ id, finding, visits: visits.slice().reverse() });
  return result;
}
