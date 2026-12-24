import { INSPECTION_SEPARATORS } from "./INSPECTION_SEPARATORS";
import { escapeInspectionText } from "./escapeInspectionText";

/**
 * Write a name so that a request reads it back as that name wherever it stands:
 * no part of it separates, matches more than itself or is trimmed. A `/` still
 * joins the names of a path.
 */
export function escapeInspectionName(name: string): string {
  return escapeInspectionText(name, `%*${INSPECTION_SEPARATORS} \t\r\n`);
}
