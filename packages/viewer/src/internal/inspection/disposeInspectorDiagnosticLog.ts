import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";
import { completeInspectorDiagnosticEpisode } from "./completeInspectorDiagnosticEpisode";
import { tellHeldInspectorEpisodes } from "./tellHeldInspectorEpisodes";

/**
 * Report a diagnostic log's outstanding measured spans when the mount ends and
 * release all retained state.
 */
export function disposeInspectorDiagnosticLog(
  log: IInspectorDiagnosticLog,
): void {
  tellHeldInspectorEpisodes(log);
  for (const episode of log.active.values())
    completeInspectorDiagnosticEpisode(log.report, episode);
  log.active.clear();
  log.seen.clear();
  log.previous = undefined;
  log.open = undefined;
  log.base = undefined;
}
