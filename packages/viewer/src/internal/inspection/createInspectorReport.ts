import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionTrail,
} from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorReportStore } from "./IInspectorReportStore";
import { INSPECTOR_REPORTS } from "./INSPECTOR_REPORTS";
import { describeInspectorIncident } from "./describeInspectorIncident";
import { recordInspectorIncidentAppend } from "./recordInspectorIncidentAppend";

/**
 * Write what a mounted scene reports into a page's store: each callback into
 * its kind, and a subject's own reports into the kinds the subject names.
 *
 * A confirmed error is also written to the console. A refusal is not kept,
 * since it changes the request.
 */
export function createInspectorReport(
  props: ICreateInspectorReportProps,
): IAutoMovieViewerInspectorScene.IReport {
  const { store }: ICreateInspectorReportProps = props;
  return {
    ready: (facts): void => store.publish(INSPECTOR_REPORTS.facts, facts),
    frame: (seconds: number): void =>
      store.publish(INSPECTOR_REPORTS.frame, {
        mediaTime: seconds,
        wallTime: performance.now() / 1000,
      }),
    legend: (entries): void => store.publish(INSPECTOR_REPORTS.legend, entries),
    labels: (placed): void => store.publish(INSPECTOR_REPORTS.labels, placed),
    motionTrails: (
      trails: readonly IAutoMovieInspectionTrail[],
      seconds: number,
    ): void =>
      store.publish(
        INSPECTOR_REPORTS.trails,
        trails.length === 0 ? null : { trails, seconds },
      ),
    sampling: (active): void =>
      store.publish(INSPECTOR_REPORTS.sampling, active),
    picks: (picks, _seconds, views, pixels): void => {
      store.publish(INSPECTOR_REPORTS.pickedViews, views);
      store.publish(INSPECTOR_REPORTS.pickedPixels, pixels);
      store.publish(INSPECTOR_REPORTS.picks, picks);
    },
    pictures: (state): void =>
      store.publish(INSPECTOR_REPORTS.pictures, state),
    drawing: (size): void => store.publish(INSPECTOR_REPORTS.drawing, size),
    precision: (state): void =>
      store.publish(INSPECTOR_REPORTS.precision, state),
    alone: (shot): void => store.publish(INSPECTOR_REPORTS.alone, shot),
    unprepared: (steps): void =>
      store.publish(INSPECTOR_REPORTS.unprepared, steps),
    sound: (state: IAutoMovieViewerInspectorScene.ISoundState): void => {
      store.publish(INSPECTOR_REPORTS.sound, state);
      if (state.status === "off") props.silenced();
    },
    error: (message: string | null): void =>
      store.publish(INSPECTOR_REPORTS.error, message),
    diagnostics: (packet): void =>
      store.publish(INSPECTOR_REPORTS.diagnostics, packet),
    diagnosticIncident: (
      incident: IAutoMovieViewerInspectorScene.IIncident,
    ): void => {
      const previous: readonly IAutoMovieViewerInspectorScene.IIncident[] =
        store.read(INSPECTOR_REPORTS.incidents);
      const next: readonly IAutoMovieViewerInspectorScene.IIncident[] = [
        ...previous,
        incident,
      ];
      recordInspectorIncidentAppend(next, previous);
      store.publish(INSPECTOR_REPORTS.incidents, next);
      console.error(
        `AutoMovie ${describeInspectorIncident(
          incident,
          store.read(INSPECTOR_REPORTS.facts)?.fps ?? null,
        )}`,
        incident.kind === "first" ? incident.observation : incident.episode,
      );
    },
    value: ({ id, value }: IAutoMovieViewerInspectorScene.IValue): void => {
      if (value === undefined) store.forget({ id });
      else store.publish({ id, initial: undefined }, value);
    },
    refused: (request: IAutoMovieCapturePlanRequest, message: string): void =>
      props.refused(request, message),
  };
}

interface ICreateInspectorReportProps {
  /** The page's store. */
  store: IInspectorReportStore;

  /** The sound is off, asked for or failed. */
  silenced: () => void;

  /** The scene refused a request and draws the given one. */
  refused: (request: IAutoMovieCapturePlanRequest, message: string) => void;
}
