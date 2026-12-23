import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { useMemo, type ChangeEvent, type JSX } from "react";

import { AutoMovieViewerInspector } from "../../../inspector/AutoMovieViewerInspector";
import type { AutoMovieViewerInspectorPlayhead } from "../../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorAction } from "../../../inspector/IAutoMovieViewerInspectorAction";
import type { IInspectorDiagnosticFeed } from "../../inspection/IInspectorDiagnosticFeed";
import { describeInspectorTime } from "../../inspection/describeInspectorTime";
import type { IInspectorIncidentGroup } from "../../inspection/groupInspectorIncidents";
import { InspectorRows } from "../InspectorRows";
import { InspectorCoveragePanel } from "./InspectorCoveragePanel";

/**
 * Diagnostics: every confirmed error this mount has reported, by finding, the one reported last first, each time it was seen with buttons that show its evidence.
 *
 * A first visit offers its witness; a span offers its first and its worst witness and says whether consecutive frames or uninterrupted playback joined it. A button stops the playhead at the witness and locates the request there through `AutoMovieViewerInspector.showFinding`, so the picture, the address and the capture command name that second with the finding's drawn entities labelled. The checkbox shows or hides the witness cubes and the status line; checks and reports continue either way.
 */
export function InspectorDiagnosticsPanel(
  props: IInspectorDiagnosticsPanelProps,
): JSX.Element {
  function show(
    observation: IAutoMovieInspectionDiagnostics.IObservation,
  ): void {
    return AutoMovieViewerInspector.showFinding({
      observation,
      paths: props.paths,
      playhead: props.playhead,
      dispatch: props.dispatch,
    });
  }
  const { groups, fps }: typeof props = props;
  const rows: IRow[] = useMemo(
    (): IRow[] =>
      groups.flatMap((group: IInspectorIncidentGroup): IRow[] => [
        { kind: "finding", id: group.id, group },
        ...group.visits.map(
          (visit: IInspectorIncidentGroup.IVisit): IRow => ({
            kind: "visit",
            id: String(visit.order),
            visit,
          }),
        ),
      ]),
    [groups],
  );
  return (
    <div>
      <label style={{ display: "block", marginBottom: 6 }}>
        <input
          type="checkbox"
          checked={props.witnesses}
          onChange={(event: ChangeEvent<HTMLInputElement>): void =>
            props.onWitnesses(event.target.checked)
          }
        />{" "}
        show witnesses
      </label>
      <InspectorCoveragePanel feed={props.feed} fps={fps} onShow={show} />
      {rows.length === 0 ? (
        <p style={{ margin: 0, color: "#666" }}>
          No confirmed error reported yet.
        </p>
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
                {row.group.finding.paths.length === 0
                  ? row.group.finding.check
                  : row.group.finding.paths.join(" / ")}
                {row.group.visits.length === 1
                  ? ""
                  : ` · ${row.group.visits.length} times`}
              </div>
            ) : (
              <Visit visit={row.visit} fps={fps} show={show} />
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
  const { fps, show }: typeof props = props;
  const witness: IAutoMovieInspectionDiagnostics.IObservation =
    incident.kind === "first" ? incident.observation : incident.episode.worst;
  return (
    <div style={{ paddingBottom: 4 }}>
      <div style={{ color: "#666" }}>
        {incident.kind === "first"
          ? `first seen at ${describeInspectorTime(witness.time, fps)}`
          : `${incident.episode.samples} ${incident.basis === "frames" ? "consecutive frames" : "painted samples in playback"} from ${describeInspectorTime(incident.firstSample, fps)} to ${describeInspectorTime(incident.episode.last, fps)}`}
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

  /** Show one observation's evidence on the picture. */
  show: (observation: IAutoMovieInspectionDiagnostics.IObservation) => void;
}

interface IInspectorDiagnosticsPanelProps {
  /**
   * Every reported incident by finding.
   */
  groups: readonly IInspectorIncidentGroup[];

  /**
   * The mounted scene's newest packet, read for a typed coverage path.
   */
  feed: IInspectorDiagnosticFeed;

  /**
   * The subject's frames per second, or null before a subject is ready.
   */
  fps: number | null;

  /**
   * The identity paths the scene draws.
   */
  paths: readonly string[];

  /**
   * Whether the witness cubes and the status line are shown.
   */
  witnesses: boolean;

  /**
   * Show or hide the witnesses.
   */
  onWitnesses: (show: boolean) => void;

  /**
   * The playhead a located finding stops at.
   */
  playhead: AutoMovieViewerInspectorPlayhead;

  /**
   * Where edits go.
   */
  dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}
