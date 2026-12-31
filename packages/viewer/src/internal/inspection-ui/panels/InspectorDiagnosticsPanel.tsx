import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { useMemo, useRef, type ChangeEvent, type JSX, type RefObject } from "react";

import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import type { IAutoMovieViewerInspectorScene } from "../../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentGroup } from "../../inspection/IInspectorIncidentGroup";
import { INSPECTOR_REPORTS } from "../../inspection/INSPECTOR_REPORTS";
import { describeFindingSubjects } from "../../inspection/describeFindingSubjects";
import { describeInspectorTime } from "../../inspection/describeInspectorTime";
import { prepareInspectorSecond } from "../../inspection/prepareInspectorSecond";
import { showInspectorFinding } from "../../inspection/showInspectorFinding";
import { InspectorRows } from "../InspectorRows";
import { useInspectorReport } from "../useInspectorReport";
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
  const incidents: readonly IAutoMovieViewerInspectorScene.IIncident[] =
    useInspectorReport(reports, INSPECTOR_REPORTS.incidents);
  // Fold newly appended incidents incrementally into persistent finding groups
  // so long playback avoids O(N^2) re-grouping on every reported incident.
  const accumulatedRef: RefObject<IIncrementalIncidents> = useRef<IIncrementalIncidents>({
    count: 0,
    first: undefined,
    last: undefined,
    groups: new Map(),
  });
  const rows: IRow[] = useMemo((): IRow[] => {
    const state: IIncrementalIncidents = accumulatedRef.current;
    const isPrefixExtension: boolean =
      state.count <= incidents.length &&
      (state.count === 0 ||
        (incidents[0] === state.first &&
          incidents[state.count - 1] === state.last));
    let startOrder: number = state.count;
    if (!isPrefixExtension) {
      state.groups.clear();
      startOrder = 0;
    }
    for (let order: number = startOrder; order < incidents.length; ++order) {
      const incident: IAutoMovieViewerInspectorScene.IIncident = incidents[order]!;
      const first: IAutoMovieInspectionDiagnostics.IObservation =
        incident.kind === "first" ? incident.observation : incident.episode.first;
      const { finding } = first;
      const id: string = incidentFindingKey(finding);
      let entry: IAccumulatedIncidentGroup | undefined = state.groups.get(id);
      if (entry === undefined) {
        entry = { id, finding, visits: [], opened: new Map() };
      } else {
        state.groups.delete(id);
      }
      const existing: number | undefined = entry.opened.get(first);
      if (existing === undefined) {
        const slot: number = entry.visits.length;
        entry.visits.push({ order, incident });
        if (incident.kind === "first") entry.opened.set(first, slot);
      } else {
        entry.visits[existing] = {
          order: entry.visits[existing]!.order,
          incident,
        };
        if (incident.kind !== "first") entry.opened.delete(first);
      }
      state.groups.set(id, entry);
    }
    state.count = incidents.length;
    state.first = incidents[0];
    state.last = incidents.length > 0 ? incidents[incidents.length - 1] : undefined;

    const groupsList: IAccumulatedIncidentGroup[] = Array.from(
      state.groups.values(),
    );
    const out: IRow[] = [];
    for (let g: number = groupsList.length - 1; g >= 0; --g) {
      const entry: IAccumulatedIncidentGroup = groupsList[g]!;
      const visits: IInspectorIncidentGroup.IVisit[] = entry.visits
        .slice()
        .reverse();
      const group: IInspectorIncidentGroup = {
        id: entry.id,
        finding: entry.finding,
        visits,
      };
      out.push({ kind: "finding", id: group.id, group });
      for (let v: number = 0; v < visits.length; ++v) {
        const visit: IInspectorIncidentGroup.IVisit = visits[v]!;
        out.push({ kind: "visit", id: String(visit.order), visit });
      }
    }
    return out;
  }, [incidents]);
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
          id={(row: IRow): string => row.id}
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

interface IAccumulatedIncidentGroup {
  readonly id: string;
  readonly finding: IAutoMovieInspectionDiagnostics.IFinding;
  readonly visits: IInspectorIncidentGroup.IVisit[];
  readonly opened: Map<IAutoMovieInspectionDiagnostics.IObservation, number>;
}

interface IIncrementalIncidents {
  count: number;
  first: IAutoMovieViewerInspectorScene.IIncident | undefined;
  last: IAutoMovieViewerInspectorScene.IIncident | undefined;
  readonly groups: Map<string, IAccumulatedIncidentGroup>;
}

/** Deterministic collision-free key for a finding without JSON serialization. */
function incidentFindingKey(
  finding: IAutoMovieInspectionDiagnostics.IFinding,
): string {
  let key: string = `${finding.check.length}:${finding.check}|${finding.key.length}:${finding.key}|`;
  key += finding.code === undefined ? "-" : `${finding.code.length}:${finding.code}`;
  key += `|${finding.paths.length}`;
  for (let i: number = 0; i < finding.paths.length; ++i) {
    const path: string = finding.paths[i]!;
    key += `|${path.length}:${path}`;
  }
  return key;
}
