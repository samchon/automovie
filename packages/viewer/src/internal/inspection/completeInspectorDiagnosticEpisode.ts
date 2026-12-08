import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorDiagnosticEpisode } from "./IInspectorDiagnosticEpisode";

/**
 * Report a closed span only if it joins more than one sample and includes a
 * new observation.
 */
export function completeInspectorDiagnosticEpisode(
  report: Pick<IAutoMovieViewerInspectorScene.IReport, "diagnosticIncident">,
  episode: IInspectorDiagnosticEpisode,
): void {
  if (episode.samples <= 1 || !episode.fresh) return;
  const { scope, first, worst, last, samples, basis } = episode;
  report.diagnosticIncident?.({
    kind: "episode",
    basis,
    episode: { scope, first, worst, last, samples },
    firstSample: episode.firstSample,
  });
}
