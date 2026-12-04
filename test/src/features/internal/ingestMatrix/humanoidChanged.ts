import type { ExternalModelMatrixObject } from "./ExternalModelMatrixObject";
import type { ExternalModelMatrixPath } from "./ExternalModelMatrixPath";
import { humanoidDocument } from "./humanoidDocument";
import { set } from "./set";

/** Mutate one field of a fresh humanoid document to create a boundary twin. */
export function humanoidChanged(
  path: ExternalModelMatrixPath,
  value: unknown,
): ExternalModelMatrixObject {
  return set(humanoidDocument(), path, value);
}
