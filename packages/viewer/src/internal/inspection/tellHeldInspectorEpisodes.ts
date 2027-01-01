import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";
import { completeInspectorDiagnosticEpisode } from "./completeInspectorDiagnosticEpisode";
import { releaseInspectorSteps } from "./releaseInspectorSteps";

/** Tell the runs that were held while the checks of an instant were unfinished. */
export function tellHeldInspectorEpisodes(log: IInspectorDiagnosticLog): void {
  const held = log.held;
  log.held = [];
  releaseInspectorSteps(held.map((run) => (): void => {
    if (log.base?.told.has(run)) return;
    log.base?.told.add(run);
    completeInspectorDiagnosticEpisode(log.report, run);
  }));
}
