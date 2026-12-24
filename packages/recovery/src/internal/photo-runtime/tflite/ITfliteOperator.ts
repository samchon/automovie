import type { ITfliteOptions } from "./ITfliteOptions";

/** One step of a TensorFlow Lite graph. */
export interface ITfliteOperator {
  /** `BuiltinOperator` of the schema. */
  code: number;

  /** Name of a custom operator, empty for a builtin one. */
  name: string;

  /** Tensors it reads, -1 for an optional one that is absent. */
  inputs: number[];

  /** Tensors it writes. */
  outputs: number[];

  /** Options of a builtin operator. */
  options: ITfliteOptions;

  /** Options of a custom operator as the 32-bit integers of its C struct. */
  custom: number[];
}
