import type { ExternalModelMatrixObject } from "./ExternalModelMatrixObject";
import type { ExternalModelMatrixPath } from "./ExternalModelMatrixPath";
import { baseDocument } from "./baseDocument";
import { set } from "./set";

/** Mutate one field of a fresh static document for a negative twin. */
export function changed(
  path: ExternalModelMatrixPath,
  value: unknown,
): ExternalModelMatrixObject {
  return set(baseDocument(), path, value);
}
