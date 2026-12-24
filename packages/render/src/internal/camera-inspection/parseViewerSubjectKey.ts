import type { IAutoMovieRenderViewerSubject } from "../../scene/viewer/IAutoMovieRenderViewerSubject";
import { unescapeInspectionText } from "../inspection-identity/unescapeInspectionText";

/**
 * Parse a key at its first colon, which ends the kind, and its last `@`, which
 * starts the revision. A percent code is the character it stands for and ends
 * nothing.
 *
 * @throws {Error} For a key without a kind, an id or a stated revision. Whether
 *   the subject exists is not read here.
 */
export function parseViewerSubjectKey(
  key: string,
): IAutoMovieRenderViewerSubject {
  const separator: number = key.indexOf(":");
  if (separator < 1)
    throw new Error(
      `subject key "${key}" names no kind; write it as "<kind>:<id>"`,
    );
  const rest: string = key.slice(separator + 1);
  // Last `@` wins, so an id written with one of its own keeps it and only the
  // trailing revision is split off.
  const revisionAt: number = rest.lastIndexOf("@");
  const id: string = revisionAt === -1 ? rest : rest.slice(0, revisionAt);
  const revision: string | null =
    revisionAt === -1 ? null : rest.slice(revisionAt + 1);
  if (id.length === 0)
    throw new Error(`subject key "${key}" names no id after its kind`);
  if (revision !== null && revision.length === 0)
    throw new Error(`subject key "${key}" ends in an empty revision`);
  return {
    kind: unescapeInspectionText(key.slice(0, separator)),
    id: unescapeInspectionText(id),
    revision: revision === null ? null : unescapeInspectionText(revision),
  };
}
