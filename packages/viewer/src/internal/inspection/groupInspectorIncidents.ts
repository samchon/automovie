import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";

/**
 * Gather reported incidents by finding, the finding reported last first and
 * each one's incidents newest first.
 *
 * A finding's first visit and the span that later closes over it are one
 * incident, told by the span once it is closed.
 *
 * @param incidents Every incident in the order reported.
 */
export function groupInspectorIncidents(
  incidents: readonly IAutoMovieViewerInspectorScene.IIncident[],
): IInspectorIncidentGroup[] {
  const groups: Map<string, IInspectorIncidentGroup> = new Map();
  incidents.forEach(
    (
      incident: IAutoMovieViewerInspectorScene.IIncident,
      order: number,
    ): void => {
      const first: IAutoMovieInspectionDiagnostics.IObservation =
        incident.kind === "first" ? incident.observation : incident.episode.first;
      const { finding } = first;
      const id: string = JSON.stringify([
        finding.check,
        finding.key,
        finding.code ?? null,
        finding.paths,
      ]);
      const visits: IInspectorIncidentGroup.IVisit[] =
        groups.get(id)?.visits ?? [];
      const opened: number = visits.findIndex(
        ({ incident: known }: IInspectorIncidentGroup.IVisit): boolean =>
          known.kind === "first" && known.observation === first,
      );
      if (opened === -1) visits.unshift({ order, incident });
      else visits[opened] = { order: visits[opened]!.order, incident };
      // A map keeps insertion order, so the finding reported last goes last.
      groups.delete(id);
      groups.set(id, { id, finding, visits });
    },
  );
  return [...groups.values()].reverse();
}

/** One finding and every separate time it was reported. */
export interface IInspectorIncidentGroup {
  /** The finding's identity as text. */
  readonly id: string;

  /** The finding as reported last. */
  readonly finding: IAutoMovieInspectionDiagnostics.IFinding;

  /** Its incidents, newest first. */
  readonly visits: IInspectorIncidentGroup.IVisit[];
}

/** What a group of incidents holds. */
export namespace IInspectorIncidentGroup {
  /** One separate time a finding was reported. */
  export interface IVisit {
    /** Its place among all incidents reported, which never changes. */
    readonly order: number;

    /** The span, or the first visit of one still open. */
    readonly incident: IAutoMovieViewerInspectorScene.IIncident;
  }
}
