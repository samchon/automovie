import type { IAutoMovieRenderViewerSubject } from "../../scene/viewer/IAutoMovieRenderViewerSubject";
import { escapeInspectionText } from "../inspection-identity/escapeInspectionText";

/**
 * Format a subject as `kind:id` or `kind:id@revision`. A character that would
 * end a part early is written as its percent code, so
 * `parseViewerSubjectKey` reads every key back to the same subject.
 */
export function formatViewerSubjectKey(
  subject: IAutoMovieRenderViewerSubject,
): string {
  const key: string = `${escapeInspectionText(subject.kind, "%:")}:${escapeInspectionText(subject.id, "%@")}`;
  return subject.revision === null
    ? key
    : `${key}@${escapeInspectionText(subject.revision, "%@")}`;
}
