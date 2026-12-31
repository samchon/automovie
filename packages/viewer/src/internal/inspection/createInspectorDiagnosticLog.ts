import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";

/**
 * Create an empty diagnostic log reporting through `report`.
 */
export function createInspectorDiagnosticLog(
  report: Pick<IAutoMovieViewerInspectorScene.IReport, "diagnosticIncident">,
): IInspectorDiagnosticLog {
  return {
    report,
    active: new Map(),
    seen: new Map(),
    previous: undefined,
    open: undefined,
    base: undefined,
    held: [],
  };
}
