import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

/** One finding about an influence: which input, what was asked of it and what helps. */
export function refuseInfluence(
  producer: string,
  kind: AutoMovieStagingFindingKind,
  value: number | readonly number[] | null,
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>> {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "compiler",
        producer,
        kind,
        severity: "error",
        segments: [],
        path: "",
        sources: [],
        iterations: [],
        value,
        expected,
        reason,
        fix,
      },
    ],
  };
}
