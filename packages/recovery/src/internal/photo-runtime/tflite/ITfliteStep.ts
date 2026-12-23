import type { Tensor } from "@tensorflow/tfjs-core";

import type { ITfliteOptions } from "./ITfliteOptions";

/** What a kernel gets to evaluate one operator. */
export interface ITfliteStep {
  /** The operands, without the optional ones that are absent. */
  inputs: Tensor[];

  /** The stored values of each operand, or null for a computed one. */
  constants: (Float32Array | Int32Array | null)[];

  /** The shape the file states for each result. */
  shapes: number[][];

  options: ITfliteOptions;

  /** 32-bit integers of a custom operator's options. */
  custom: number[];
}
