import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";
import { completeInspectorDiagnosticEpisode } from "./completeInspectorDiagnosticEpisode";

/** Tell the runs that were held while the checks of an instant were unfinished. */
export function tellHeldInspectorEpisodes(log: IInspectorDiagnosticLog): void {
  for (const run of log.held) {
    if (log.base?.told.has(run)) continue;
    log.base?.told.add(run);
    completeInspectorDiagnosticEpisode(log.report, run);
  }
  log.held = [];
}
