import { HUMAN_SAMPLED_KNOT_LIMIT_INITIAL_SPANS as INITIAL_SPANS } from "./HUMAN_SAMPLED_KNOT_LIMIT_INITIAL_SPANS";

/**
 * The most knots a stretch may take for its spacing to come down to a step
 * and no further: AutoKnots starts from six uniform knots and halves a
 * sub-interval at a time, so its spacings are the stretch's fifth halved `k`
 * times, and the limit is the knots of the fewest halvings that bring that
 * spacing to the step or under it, `5 * 2^k + 1`.
 * Parameter width: The stretch's length, seconds.
 * Parameter step: The finest spacing asked, seconds.
 * Returns: The knot limit.
 */
export function humanSampledKnotLimit(width: number, step: number): number {
  const halvings: number = Math.max(
    0,
    Math.ceil(Math.log2(width / (INITIAL_SPANS * step)) - 1e-9),
  );
  return INITIAL_SPANS * 2 ** halvings + 1;
}
