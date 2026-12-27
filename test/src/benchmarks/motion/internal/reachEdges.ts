import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * The first miss on the clock need not be the first reported.
 * Give the relations on each side of it in declaration order.
 */
export function reachEdges(
  misses: readonly { readonly name: string; readonly interval: IAutoMovieMotionInterval; readonly worst: number | null }[],
  relations: readonly { readonly statement: { readonly path: readonly string[] }; readonly interval: IAutoMovieMotionInterval }[],
) {
  let first: (typeof misses)[number] | undefined;
  for (const miss of misses)
    if (!first || miss.interval.start < first.interval.start) first = miss;
  if (!first) return null;
  const edge = (t: number) => ({
    second: t,
    left: relations.filter(({ interval }) => interval.start < t && t <= interval.end).map(
      ({ statement }) => statement.path,
    ),
    right: relations.filter(({ interval }) => interval.start <= t && t < interval.end).map(
      ({ statement }) => statement.path,
    ),
  });
  return {
    ...first,
    begin: edge(first.interval.start),
    peak: first.worst === null ? null : edge(first.worst),
  };
}
