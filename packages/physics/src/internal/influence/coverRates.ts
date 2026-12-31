import type { IRates } from "./IRates";

/** Bound several values at once by the greatest size of each order. */
export function coverRates(first: IRates, ...others: readonly IRates[]): IRates {
  return others.reduce(
    (all, { terms, rest }) => ({
      terms: all.terms.slice(0, terms.length).map((term, order) => Math.max(term, terms[order]!)),
      rest: Math.max(all.rest, rest),
    }),
    first,
  );
}
