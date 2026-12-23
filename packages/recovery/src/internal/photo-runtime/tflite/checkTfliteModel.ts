import type { ITfliteModel } from "./ITfliteModel";
import type { ITfliteOperator } from "./ITfliteOperator";
import { TFLITE_KERNELS } from "./TFLITE_KERNELS";

/**
 * Refuse a graph with an operator that has no kernel here.
 *
 * @throws {Error} Naming every such operator.
 */
export function checkTfliteModel(model: ITfliteModel): void {
  const missing: Set<string> = new Set(
    model.operators
      .filter(({ code, name }: ITfliteOperator): boolean => !Object.hasOwn(TFLITE_KERNELS, name || code))
      .map(({ code, name }: ITfliteOperator): string => name || `builtin ${code}`),
  );
  if (missing.size > 0)
    throw new Error(`The TensorFlow Lite operators ${[...missing].join(", ")} are not supported`);
}
