import type { IHumanKeyPlacement } from "./IHumanKeyPlacement";
import { placeHumanFittedKeys } from "./placeHumanFittedKeys";

/**
 * Place enough keys to keep a path within its evaluator's error bound, each
 * key its own second.
 */
export function placeHumanKeys(props: IHumanKeyPlacement): number[] {
  return placeHumanFittedKeys({
    times: props.times,
    fit: (time: number): number => time,
    error: (times: readonly number[]): ((t: number) => number) =>
      props.error(times),
  }).times;
}
