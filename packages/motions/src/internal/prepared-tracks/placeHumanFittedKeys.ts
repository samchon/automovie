import type { IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

import { HUMAN_PATH_FINEST } from "../action-preparation/HUMAN_PATH_FINEST";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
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
): IAutoMovieResult<IHumanFittedKeys<K>, IAutoMovieMotionError, IHumanFittedKeys<K> | null> {
  let times: number[] = [];
  let keys: K[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  const fit = props.fitResult ?? ((time: number): IAutoMovieResult.ISuccess<K, IAutoMovieMotionError> => ({
    success: true, value: props.fit!(time),
  }));
  const opening = place(props.times);
  if (!opening.success) return opening;
  ({ times, keys } = opening.value);
  for (;;) {
    const error: (t: number) => number = props.error(keys, times);
    const next: number[] = [times[0]!];
    let deepest: number = 1;
    let blocked: { time: number; span: number } | undefined;
    let firstMiss: number | undefined;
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
        firstMiss ??= i;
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
      return {
        success: false,
        value: prefix(times, keys, firstMiss!),
        errors: [toHumanMotionError({
          kind: "parameter",
          axis: "to",
          value: blocked.time,
          feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
          reason: `the path turns too sharply at ${blocked.time.toFixed(3)} s: its curve misses it by ${deepest.toFixed(2)} of its bound between keys ${blocked.span.toFixed(3)} s apart`,
          fix: "give the path more time",
        })],
        ...(warnings.length === 0 ? {} : { warnings }),
      };
    if (next.length <= times.length)
      return { success: true, value: { times, keys }, ...(warnings.length === 0 ? {} : { warnings }) };
    // Each inserted second lies strictly inside its interval, so the kept
    // seconds appear in `next` in order and keep their keys.
    const refined = place(next);
    if (!refined.success) return refined;
    ({ times, keys } = refined.value);
  }

  function place(seconds: readonly number[]): IAutoMovieResult<IHumanFittedKeys<K>, IAutoMovieMotionError, IHumanFittedKeys<K> | null> {
    const placed: K[] = [];
    let kept: number = 0;
    for (const time of seconds) {
      if (time === times[kept]) {
        placed.push(keys[kept++]!);
        continue;
      }
      const fitted = fit(time);
      warnings.push(...(fitted.warnings ?? []));
      if (!fitted.success)
        return {
          ...fitted,
          value: prefix(seconds, placed, placed.length),
          ...(warnings.length === 0 ? {} : { warnings }),
        };
      placed.push(fitted.value);
    }
    return { success: true, value: { times: [...seconds], keys: placed } };
  }

  function prefix(seconds: readonly number[], fitted: readonly K[], count: number): IHumanFittedKeys<K> | null {
    while (count >= 2) {
      const admitted = { times: seconds.slice(0, count), keys: fitted.slice(0, count) };
      const error = props.error(admitted.keys, admitted.times);
      let i: number = 1;
      for (; i < count; ++i) {
        const start = admitted.times[i - 1]!;
        const width = admitted.times[i]! - start;
        if ([0.25, 0.5, 0.75].some((u) => error(start + width * u) > 1)) break;
      }
      if (i === count) return admitted;
      count = i;
    }
    return null;
  }
}
