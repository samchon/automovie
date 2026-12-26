import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";

/** Deeply freeze a constant report descriptor table so callers cannot mutate shared defaults. */
function freezeDeep<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const entry of Object.values(value as Record<string, unknown>))
      freezeDeep(entry);
    Object.freeze(value);
  }
  return value;
}

/** The kinds of report every mounted subject gives. */
export const INSPECTOR_REPORTS: IAutoMovieViewerInspectorReports.IOwn =
  freezeDeep<IAutoMovieViewerInspectorReports.IOwn>({
    facts: { id: "automovie.facts", initial: null },
    frame: { id: "automovie.frame", initial: null },
    legend: { id: "automovie.legend", initial: [] },
    labels: {
      id: "automovie.labels",
      initial: { labels: [], dropped: 0, droppedLabels: [] },
    },
    trails: { id: "automovie.trails", initial: null },
    sampling: { id: "automovie.sampling", initial: false },
    pictures: {
      id: "automovie.pictures",
      initial: { pictures: [], missing: 0 },
    },
    picks: { id: "automovie.picks", initial: [] },
    pickedViews: { id: "automovie.pickedViews", initial: [] },
    pickedPixels: { id: "automovie.pickedPixels", initial: [] },
    drawing: { id: "automovie.drawing", initial: null },
    precision: { id: "automovie.precision", initial: null },
    alone: { id: "automovie.alone", initial: null },
    unprepared: { id: "automovie.unprepared", initial: [] },
    sound: { id: "automovie.sound", initial: { status: "off", message: null } },
    error: { id: "automovie.error", initial: null },
    diagnostics: { id: "automovie.diagnostics", initial: null },
    incidents: { id: "automovie.incidents", initial: [] },
  });
