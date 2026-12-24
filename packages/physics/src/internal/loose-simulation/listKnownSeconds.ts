import type { ILooseCase } from "./ILooseCase";
import { listChanges } from "./listChanges";

/** Seconds that are one, so that no step is shorter than rounding. */
const SAME: number = 1 / 1_073_741_824;

/**
 * List the seconds at which something that is known changes, with both ends of the request.
 *
 * Between two of them a movement changes only by its own mechanics.
 */
export function listKnownSeconds(one: ILooseCase): readonly number[] {
  const { start, end } = one.props.interval;
  const seconds: readonly number[] = listChanges(one).filter((second) => second > start + SAME && second < end - SAME).sort((a, b) => a - b);
  return [start, ...seconds.filter((second, at) => at === 0 || second > seconds[at - 1] + SAME), end];
}
