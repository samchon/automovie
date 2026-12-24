import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/**
 * One finding about solids, pairs or places that were asked for a distance.
 *
 * @param producer Name of the service as it is registered.
 * @param finding Where it is, what was asked, what stands against it and what can be changed.
 */
export function clearanceFinding(
  producer: string,
  finding: Pick<
    IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>,
    "kind" | "segments" | "value" | "expected" | "reason" | "fix"
  >,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  return {
    domain: "compiler",
    producer,
    severity: "error",
    path: "",
    sources: [],
    iterations: [],
    ...finding,
  };
}
