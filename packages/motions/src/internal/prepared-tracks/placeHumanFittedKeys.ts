import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_PATH_FINEST } from "../action-preparation/HUMAN_PATH_FINEST";
import type { IHumanFittedKeyPlacement } from "./IHumanFittedKeyPlacement";
import type { IHumanFittedKeys } from "./IHumanFittedKeys";

/*
 * AutoKnots (Vitenti, de Simoni, Penna-Lima and Barroso 2024, §2.2) refines
 * failing intervals against one fit. Quarter-point reads catch misses
 * that disappear at the symmetric midpoint.
 */
/**
 * Place enough keys to keep a path within its evaluator's error bound.
 *
 * Start at the required keys and refine at each interval's worst sample.
 * Fit each key once, when its second is placed, and keep it in place as later
 * keys are inserted around it. Refuse when the deepest remaining miss cannot
 * split at film resolution.
 */
export function placeHumanFittedKeys<K>(
  props: IHumanFittedKeyPlacement<K>,
): IHumanFittedKeys<K> {
  let times: number[] = [...props.times];
  let keys: K[] = times.map((time: number): K => props.fit(time));
  for (;;) {
    const error: (t: number) => number = props.error(keys, times);
    const next: number[] = [times[0]!];
    let deepest: number = 1;
    let blocked: { time: number; span: number } | undefined;
    for (let i: number = 1; i < times.length; ++i) {
      const start: number = times[i - 1]!;
      const end: number = times[i]!;
      const span: number = end - start;
      let worst: number = 1;
      let placed: number | undefined;
      for (const u of [0.25, 0.5, 0.75]) {
        const t: number = start + span * u;
        const read: number = error(t);
        if (read <= worst) continue;
        worst = read;
        placed = t;
      }
      if (placed !== undefined) {
        const canSplit: boolean = span >= 2 * HUMAN_PATH_FINEST;
        if (worst > deepest) {
          deepest = worst;
          blocked = canSplit ? undefined : { time: placed, span };
        }
        if (canSplit)
          next.push(
            Math.min(
              Math.max(placed, start + HUMAN_PATH_FINEST),
              end - HUMAN_PATH_FINEST,
            ),
          );
      }
      next.push(end);
    }
    if (blocked !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: blocked.time,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
        reason: `the path turns too sharply at ${blocked.time.toFixed(3)} s: its curve misses it by ${deepest.toFixed(2)} of its bound between keys ${blocked.span.toFixed(3)} s apart`,
        fix: "give the path more time",
      });
    if (next.length <= times.length) return { times, keys };
    // Each inserted second lies strictly inside its interval, so the kept
    // seconds appear in `next` in order and keep their keys.
    let kept: number = 0;
    keys = next.map((time: number): K =>
      time === times[kept] ? keys[kept++]! : props.fit(time),
    );
    times = next;
  }
}
