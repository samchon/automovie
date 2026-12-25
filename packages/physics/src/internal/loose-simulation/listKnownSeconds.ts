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
  const seconds: readonly number[] = listChanges(one).filter((second) => second > start + SAME && second < end - SAME).sort(
    (a, b) => a - b,
  );
  return [
    start,
    ...seconds.filter((second, at) => at === 0 || second > seconds[at - 1] + SAME),
    end,
  ];
}
