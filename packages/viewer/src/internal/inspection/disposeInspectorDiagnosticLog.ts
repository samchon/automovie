import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";
import { completeInspectorDiagnosticEpisode } from "./completeInspectorDiagnosticEpisode";
import { releaseInspectorSteps } from "./releaseInspectorSteps";
import { tellHeldInspectorEpisodes } from "./tellHeldInspectorEpisodes";

/**
 * Report a diagnostic log's outstanding measured spans when the mount ends and
 * release all retained state.
 */
export function disposeInspectorDiagnosticLog(
  log: IInspectorDiagnosticLog,
): void {
  const active = Array.from(log.active.values(), (episode) =>
    (): void => completeInspectorDiagnosticEpisode(log.report, episode),
  );
  log.active.clear();
  log.seen.clear();
  log.previous = undefined;
  log.open = undefined;
  try {
    releaseInspectorSteps([(): void => tellHeldInspectorEpisodes(log), ...active]);
  } finally {
    log.base = undefined;
  }
}
