/** A matched measurement describes one stage, never a mixture of hot and cold work. */
export interface IModelTrial {
  /** Exact revision and local change identity observed by the caller. */
  readonly revision: string;
  /** Stable identity of the model or assembly under measurement. */
  readonly subject: string;
  /** Single stage charged to the timing comparison. */
  readonly stage: "construction" | "rigging" | "encoding" | "decoding" | "sampling" | "capture";
  /** An evicted edit follows an accepted replacement on the same reader. */
  readonly cache: "cold" | "retained" | "evicted" | "restored";
  /**
   * Execution threads including the caller.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly threads: number;
  /** Exact requested inputs including controls, sampling policy and resolution. */
  readonly inputs: string;
  /** Ordered requests, including the checks the caller enabled. */
  readonly requests: readonly string[];
  /** Effective per-part geometry and ordering, with no coalescing by ID. */
  readonly parts: readonly string[];
  /**
   * Occurrences of the model in the request.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly instances: number;
  /**
   * Effective primitive count at the observed stage.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly primitives: number;
  /** Digest of ordered primitive kinds and directed mesh indices. */
  readonly topology: string;
  /** Actual geometric resolution and active detail policy. */
  readonly detail: string;
  /** Ordered contact requests evaluated in the observed frame. */
  readonly contacts: readonly string[];
  /** Present for drawn trials, null for stages without a rendered view. */
  readonly backend: string | null;
  /** Resolved camera identity, null for nonvisual stages. */
  readonly camera: string | null;
  /** Ordered refusals, errors and warnings, including partial results. */
  readonly diagnostics: readonly string[];
  /** Digest of every requested output in its delivered order. */
  readonly output: string;
  /** Independent stage-specific evidence beyond a serialized model digest. */
  readonly witnesses: readonly string[];
}
