import { inspectorIncidentIdentityOf } from "../inspection/inspectorIncidentIdentityOf";
import { readInspectorIncidentAppendToken } from "../inspection/readInspectorIncidentAppendToken";
import type { IAutoMovieViewerInspectorPanel } from "../../inspector/IAutoMovieViewerInspectorPanel";
import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import { INSPECTOR_INCIDENT_COUNT } from "../inspection/INSPECTOR_INCIDENT_COUNT";
import { InspectorDiagnosticsPanel } from "./panels/InspectorDiagnosticsPanel";
import { InspectorMarksPanel } from "./panels/InspectorMarksPanel";
import { InspectorMotionTrailPanel } from "./panels/InspectorMotionTrailPanel";
import { InspectorPickPanel } from "./panels/InspectorPickPanel";
import { InspectorRequestPanel } from "./panels/InspectorRequestPanel";
import { InspectorSelectionPanel } from "./panels/InspectorSelectionPanel";
import { InspectorShadePanel } from "./panels/InspectorShadePanel";
import { InspectorViewPanel } from "./panels/InspectorViewPanel";
import { summarizeInspectorPaths } from "./summarizeInspectorPaths";

/** The inspector's own panels. */
export const INSPECTOR_PANELS: readonly IAutoMovieViewerInspectorPanel[] = [
  {
    ...{ id: "view", title: "View", order: 100 },
    applies: (): boolean => true,
    open: (): boolean => true,
    Component: InspectorViewPanel,
  },
  {
    ...{ id: "shade", title: "Shade", order: 200 },
    applies: (): boolean => true,
    open: (): boolean => true,
    Component: InspectorShadePanel,
  },
  {
    ...{ id: "marks", title: "Marks", order: 300 },
    applies: (): boolean => true,
    note: ({ request }): string =>
      request.inspection.marks.length === 0
        ? "none on"
        : `${request.inspection.marks.length} on`,
    Component: InspectorMarksPanel,
  },
  {
    ...{ id: "trails", title: "Motion trails", order: 400 },
    applies: ({ request, reports }): boolean =>
      request.inspection.trail.length !== 0 &&
      reports.read(INSPECTOR_REPORTS.trails) !== null,
    note: ({ reports }): string =>
      countInspectorEntries(
        reports.read(INSPECTOR_REPORTS.trails)?.trails.length ?? 0,
        "path",
      ),
    open: (): boolean => true,
    Component: InspectorMotionTrailPanel,
  },
  {
    ...{ id: "selection", title: "Selection", order: 500 },
    applies: (): boolean => true,
    note: ({ request, facts }): string =>
      summarizeInspectorPaths(request, facts?.paths.length ?? 0),
    Component: InspectorSelectionPanel,
  },
  {
    ...{ id: "picks", title: "Picks", order: 600 },
    applies: ({ request }): boolean => request.inspection.pick.length !== 0,
    note: ({ request }): string =>
      countInspectorEntries(request.inspection.pick.length, "point"),
    open: (): boolean => true,
    Component: InspectorPickPanel,
  },
  {
    ...{ id: "diagnostics", title: "Diagnostics", order: 700 },
    applies: (): boolean => true,
    note: (context): string => {
      const count: number = countReported(context);
      return count === 0 ? "none reported" : `${count} reported`;
    },
    open: (context): boolean => countReported(context) !== 0,
    Component: InspectorDiagnosticsPanel,
  },
  {
    ...{ id: "request", title: "Request", order: 800 },
    applies: (): boolean => true,
    note: ({ captureOffers }): string =>
      captureOffers.length === 0 ? "address" : "address and capture command",
    Component: InspectorRequestPanel,
  },
];

/** A number of things in words. */
function countInspectorEntries(count: number, name: string): string {
  return `${count} ${name}${count === 1 ? "" : "s"}`;
}

/** How many separate times a confirmed error was seen. */
function countReported({
  reports,
}: IAutoMovieViewerInspectorPanel.IContext): number {
  const total = reports.read(INSPECTOR_INCIDENT_COUNT);
  if (total !== undefined) return total;
  // External report providers may expose only the public incident array.
  const incidents = reports.read(INSPECTOR_REPORTS.incidents);
  if (incidents.length === 0) return 0;
  const count = readInspectorIncidentAppendToken(incidents)?.visits;
  if (count !== undefined) return count;
  const visits = new Set<object>();
  for (const incident of incidents)
    visits.add(inspectorIncidentIdentityOf(
      incident.kind === "first" ? incident.observation : incident.episode.first,
    ));
  return visits.size;
}
