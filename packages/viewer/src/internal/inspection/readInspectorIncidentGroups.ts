import type { IInspectorIncidentAccumulator } from "./IInspectorIncidentAccumulator";
import type { IInspectorIncidentGroup } from "./IInspectorIncidentGroup";

/** Read the accumulated groups, the finding reported last first and visits newest first. */
export function readInspectorIncidentGroups(
  state: IInspectorIncidentAccumulator,
): IInspectorIncidentGroup[] {
  const result: IInspectorIncidentGroup[] = [];
  for (const entry of state.groups.values()) {
    entry.snapshot ??= {
      id: entry.id,
      finding: entry.finding,
      visits: entry.visits.slice().reverse(),
    };
    result.push(entry.snapshot);
  }
  return result.reverse();
}
