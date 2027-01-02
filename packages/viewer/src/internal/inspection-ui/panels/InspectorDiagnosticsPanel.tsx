import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { useMemo, useSyncExternalStore, type ChangeEvent, type JSX } from "react";

import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import type { IAutoMovieViewerInspectorScene } from "../../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentGroup } from "../../inspection/IInspectorIncidentGroup";
import { INSPECTOR_INCIDENT_GROUPS } from "../../inspection/INSPECTOR_INCIDENT_GROUPS";
import { INSPECTOR_REPORTS } from "../../inspection/INSPECTOR_REPORTS";
import { accumulateInspectorIncidents } from "../../inspection/accumulateInspectorIncidents";
import { createInspectorIncidentAccumulator } from "../../inspection/createInspectorIncidentAccumulator";
import { readInspectorIncidentGroups } from "../../inspection/readInspectorIncidentGroups";
import { describeFindingSubjects } from "../../inspection/describeFindingSubjects";
import { describeInspectorTime } from "../../inspection/describeInspectorTime";
import { prepareInspectorSecond } from "../../inspection/prepareInspectorSecond";
import { showInspectorFinding } from "../../inspection/showInspectorFinding";
import { InspectorRows } from "../InspectorRows";
import { InspectorCoveragePanel } from "./InspectorCoveragePanel";

/**
 * Diagnostics: every confirmed error this mount has reported, by finding, the one reported last first, each time it was seen with buttons that show its evidence.
 *
 * A first visit offers its witness; a span offers its first and its worst witness and says whether consecutive frames or uninterrupted playback joined it. A button stops the playhead at the witness and locates the request there through `showInspectorFinding`, so the picture, the address and the capture command name that second with the finding's drawn entities labelled. The checkbox shows or hides the witness cubes and the status line; checks and reports continue either way.
 */
export function InspectorDiagnosticsPanel(
  props: IInspectorDiagnosticsPanelProps,
): JSX.Element {
  function show(
    observation: IAutoMovieInspectionDiagnostics.IObservation,
  ): void {
    return showInspectorFinding({
      observation,
      paths: facts?.paths ?? [],
      playhead,
      dispatch,
    });
  }
  const {
    facts,
    fps,
    playhead,
    reports,
    dispatch,
    witnesses,
    showWitnesses,
  }: typeof props.context = props.context;
  const formatSecond: (seconds: number) => string = useMemo(
    (): ((seconds: number) => string) => prepareInspectorSecond(fps),
    [fps],
  );
  const source = useMemo(() => {
    if (reports.read(INSPECTOR_INCIDENT_GROUPS) !== undefined)
      return {
        subscribe: (listener: () => void) => reports.subscribe(INSPECTOR_INCIDENT_GROUPS, listener),
        read: () => reports.read(INSPECTOR_INCIDENT_GROUPS)!,
      };
    // Other report providers may publish only the public array.
    const state = createInspectorIncidentAccumulator();
    let previous: readonly IAutoMovieViewerInspectorScene.IIncident[] | undefined;
    let snapshot: readonly IInspectorIncidentGroup[] = [];
    return {
      subscribe: (listener: () => void) => reports.subscribe(INSPECTOR_REPORTS.incidents, listener),
      read: (): readonly IInspectorIncidentGroup[] => {
        const incidents = reports.read(INSPECTOR_REPORTS.incidents);
        if (incidents !== previous) {
          accumulateInspectorIncidents(state, incidents);
          snapshot = readInspectorIncidentGroups(state);
          previous = incidents;
        }
        return snapshot;
      },
    };
  }, [reports]);
  const groups = useSyncExternalStore(source.subscribe, source.read, source.read);
  const rows: IRow[] = useMemo((): IRow[] => {
    const out: IRow[] = [];
    for (const group of groups) {
      out.push({ kind: "finding", id: group.id, group });
      for (const visit of group.visits)
        out.push({ kind: "visit", id: String(visit.order), visit });
    }
    return out;
  }, [groups]);
  return (
    <div>
      <label className="am-line am-gap">
        <input
          type="checkbox"
          checked={witnesses}
          onChange={(event: ChangeEvent<HTMLInputElement>): void =>
            showWitnesses(event.target.checked)
          }
        />{" "}
        show witnesses
      </label>
      <InspectorCoveragePanel reports={reports} fps={fps} onShow={show} />
      {rows.length === 0 ? (
        <p className="am-muted">No confirmed error reported yet.</p>
      ) : (
        <InspectorRows
          label="Confirmed errors"
          rows={rows}
          id={rowId}
        >
          {(row: IRow): JSX.Element =>
            row.kind === "finding" ? (
              <div>
                <code>{row.group.finding.code}</code>{" "}
                {describeFindingSubjects(row.group.finding) ||
                  row.group.finding.check}
                {row.group.visits.length === 1
                  ? ""
                  : ` · ${row.group.visits.length} times`}
              </div>
            ) : (
              <Visit
                visit={row.visit}
                fps={fps}
                formatSecond={formatSecond}
                show={show}
              />
            )
          }
        </InspectorRows>
      )}
    </div>
  );
}

/** Keep measured names and offsets across draws of the same rows. */
function rowId(row: IRow): string {
  return row.id;
}

/** When one incident was seen, and the buttons that show it. */
function Visit(props: IVisitProps): JSX.Element {
  const { incident }: IInspectorIncidentGroup.IVisit = props.visit;
  const { fps, formatSecond, show }: typeof props = props;
  const witness: IAutoMovieInspectionDiagnostics.IObservation =
    incident.kind === "first" ? incident.observation : incident.episode.worst;
  return (
    <div className="am-entry">
      <div className="am-muted">
        {incident.kind === "first"
          ? `first seen at ${describeInspectorTime(witness.time, fps, formatSecond)}`
          : `${incident.episode.samples} ${incident.basis === "frames" ? "consecutive frames" : "painted samples in playback"} from ${describeInspectorTime(incident.firstSample, fps, formatSecond)} to ${describeInspectorTime(incident.episode.last, fps, formatSecond)}`}
      </div>
      {incident.kind === "first" ? (
        <button type="button" onClick={(): void => show(witness)}>
          show
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={(): void => show(incident.episode.first)}
          >
            first
          </button>{" "}
          <button type="button" onClick={(): void => show(witness)}>
            worst
          </button>
        </>
      )}
    </div>
  );
}

/** A finding's heading or one time it was seen. */
type IRow =
  | {
      readonly kind: "finding";
      readonly id: string;
      readonly group: IInspectorIncidentGroup;
    }
  | {
      readonly kind: "visit";
      readonly id: string;
      readonly visit: IInspectorIncidentGroup.IVisit;
    };

interface IVisitProps {
  /** The incident. */
  visit: IInspectorIncidentGroup.IVisit;

  /** The subject's frames per second, or null before a subject is ready. */
  fps: number | null;

  /** Prepared second formatter held by the panel for `fps`. */
  formatSecond: (seconds: number) => string;

  /** Show one observation's evidence on the picture. */
  show: (observation: IAutoMovieInspectionDiagnostics.IObservation) => void;
}

interface IInspectorDiagnosticsPanelProps {
  /** The inspector's state. */
  readonly context: IAutoMovieViewerInspectorPanel.IContext;
}

