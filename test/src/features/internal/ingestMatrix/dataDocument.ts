import type { ExternalModelMatrixObject } from "./ExternalModelMatrixObject";
import { changed } from "./changed";

/**
 * Replace the static buffer URI with a declared data-URI payload for byte
 * admission.
 */
export function dataDocument(uri: string): ExternalModelMatrixObject {
  return changed(["buffers", 0, "uri"], uri);
}
