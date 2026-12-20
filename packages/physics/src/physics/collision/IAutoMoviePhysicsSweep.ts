/** First contact along a linear cast, expressed as fractions of the cast. */
export type IAutoMoviePhysicsSweep =
  | { readonly type: "clear" }
  | {
      readonly type: "hit";
      /** Last clear prefix, absent when the start overlaps. */
      readonly safe: number | null;
      /** First blocked prefix, zero for initial contact. */
      readonly hit: number;
      /** All simultaneous witnesses in input order. */
      readonly ids: readonly string[];
    }
  | {
      readonly type: "uncertain";
      /** Last prefix known to be clear, if any. */
      readonly safe: number | null;
      /** Candidates whose distances remained unresolved. */
      readonly ids: readonly string[];
    };
