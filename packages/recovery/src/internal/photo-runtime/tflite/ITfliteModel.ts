import type { ITfliteOperator } from "./ITfliteOperator";
import type { ITfliteTensor } from "./ITfliteTensor";

/** The main graph of a TensorFlow Lite file. */
export interface ITfliteModel {
  tensors: ITfliteTensor[];

  /** Tensors the caller supplies. */
  inputs: number[];

  /** Tensors the graph answers with. */
  outputs: number[];

  /** Its steps in the order of evaluation. */
  operators: ITfliteOperator[];
}
