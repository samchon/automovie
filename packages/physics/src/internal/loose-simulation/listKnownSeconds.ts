import type { ILooseCase } from "./ILooseCase";
import { SAME } from "./SAME";
import { listChanges } from "./listChanges";

/**
 * List the seconds at which something that is known changes, with both ends of the request.
 *
 * Between two of them a movement changes only by its own mechanics.
 */
export function listKnownSeconds(one: ILooseCase): readonly number[] {
  const { start, end } = one.props.interval;
  const seconds: number[] = listChanges(one)
    .filter((second) => second - start > SAME && end - second > SAME)
    .sort((a, b) => a - b);
  // Each span owns the changes within SAME of its start. Comparing with
  // the last discarded time instead can lose the end of a chain of jumps.
  const known: number[] = [start];
  for (const second of seconds)
    if (second - known[known.length - 1]! > SAME) known.push(second);
  known.push(end);
  return known;
}
