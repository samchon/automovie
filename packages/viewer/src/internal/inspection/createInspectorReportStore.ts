import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorReportStore } from "./IInspectorReportStore";
import { INSPECTOR_REPORTS } from "./INSPECTOR_REPORTS";
import { INSPECTOR_INCIDENT_COUNT } from "./INSPECTOR_INCIDENT_COUNT";
import { INSPECTOR_INCIDENT_GROUPS } from "./INSPECTOR_INCIDENT_GROUPS";
import { appendInspectorIncident } from "./appendInspectorIncident";
import { createInspectorIncidentAccumulator } from "./createInspectorIncidentAccumulator";
import { inspectorIncidentIdentityOf } from "./inspectorIncidentIdentityOf";
import { readInspectorIncidentGroups } from "./readInspectorIncidentGroups";
import { recordInspectorIncidentAppend } from "./recordInspectorIncidentAppend";
import { releaseInspectorSteps } from "./releaseInspectorSteps";

/**
 * Create the report store of one page. A listener hears its
 * own kind alone, and only when the value is another one.
 */
export function createInspectorReportStore(): IInspectorReportStore {
  const values: Map<string, unknown> = new Map();
  const listeners: Map<string, Set<() => void>> = new Map();
  const incidents = INSPECTOR_REPORTS.incidents;
  let pending: IAutoMovieViewerInspectorScene.IIncident[] = [];
  const identities: Set<object> = new Set();
  const grouped = createInspectorIncidentAccumulator();
  let groups: ReturnType<typeof readInspectorIncidentGroups> | undefined;
  function resetGroups(): void {
    grouped.groups.clear();
    grouped.count = 0;
    groups = undefined;
  }
  function readGroups(): ReturnType<typeof readInspectorIncidentGroups> {
    const published = (values.get(incidents.id) as typeof incidents.initial | undefined)
      ?? incidents.initial;
    const length = published.length + pending.length;
    if (grouped.count !== length || groups === undefined) {
      while (grouped.count < length) {
        const order = grouped.count;
        const incident = order < published.length
          ? published[order]!
          : pending[order - published.length]!;
        appendInspectorIncident(grouped.groups, incident, order);
        ++grouped.count;
      }
      groups = readInspectorIncidentGroups(grouped);
    }
    return groups;
  }
  let notifiedCount = 0;
  let depth = 0;
  let changed = false;
  function remember(incident: IAutoMovieViewerInspectorScene.IIncident): void {
    identities.add(inspectorIncidentIdentityOf(
      incident.kind === "first" ? incident.observation : incident.episode.first,
    ));
  }
  function snapshot(): void {
    if (pending.length === 0) return;
    const previous = (values.get(incidents.id) as typeof incidents.initial | undefined)
      ?? incidents.initial;
    const next = previous.concat(pending);
    pending = [];
    recordInspectorIncidentAppend(next, previous, identities.size);
    values.set(incidents.id, next);
  }
  function tell(id: string): void {
    const callbacks = [...(listeners.get(id) ?? [])];
    if (id !== incidents.id) {
      for (const callback of callbacks) callback();
      return;
    }
    callbacks.push(...(listeners.get(INSPECTOR_INCIDENT_GROUPS.id) ?? []));
    if (notifiedCount !== identities.size) {
      notifiedCount = identities.size;
      callbacks.push(...(listeners.get(INSPECTOR_INCIDENT_COUNT.id) ?? []));
    }
    releaseInspectorSteps(callbacks);
  }
  function forget({ id }: Pick<IKind<unknown>, "id">): void {
    const dirty = id === incidents.id && pending.length !== 0;
    if (id === incidents.id) {
      resetGroups();
      identities.clear();
      pending = [];
      changed = false;
    }
    if (values.delete(id) || dirty) tell(id);
  }
  return {
    // The kind that is read is the one that was published, and it holds the type.
    read: <T>(kind: IKind<T>): T => {
      if (Object.is(kind, INSPECTOR_INCIDENT_COUNT)) return identities.size as T;
      if (Object.is(kind, INSPECTOR_INCIDENT_GROUPS)) return readGroups() as T;
      if (kind.id === incidents.id) snapshot();
      return values.has(kind.id) ? (values.get(kind.id) as T) : kind.initial;
    },
    appendIncident: (incident): void => {
      remember(incident);
      pending.push(incident);
      if (depth === 0) tell(incidents.id);
      else changed = true;
    },
    batchIncidents: (work): void => {
      ++depth;
      releaseInspectorSteps([work, (): void => {
        --depth;
        if (depth === 0 && changed) {
          changed = false;
          tell(incidents.id);
        }
      }]);
    },
    subscribe: (
      { id }: Pick<IKind<unknown>, "id">,
      listener: () => void,
    ): (() => void) => {
      const own: Set<() => void> = listeners.get(id) ?? new Set();
      listeners.set(id, own.add(listener));
      return (): void => {
        own.delete(listener);
      };
    },
    publish: <T>({ id }: IKind<T>, value: T): void => {
      if (id === incidents.id) {
        if (pending.length === 0 && Object.is(values.get(id), value)) return;
        resetGroups();
        pending = [];
        changed = false;
        identities.clear();
        if (Array.isArray(value)) {
          const list: typeof incidents.initial = value;
          for (const incident of list) remember(incident);
        }
      } else if (values.has(id) && Object.is(values.get(id), value)) return;
      values.set(id, value);
      tell(id);
    },
    forget,
    clear: (): void => {
      const ids = new Set(values.keys());
      if (pending.length) ids.add(incidents.id);
      for (const id of ids) forget({ id });
    },
  };
}

type IKind<T> = IAutoMovieViewerInspectorReports.IKind<T>;
