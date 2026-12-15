import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { verifyHumanDrivenGripKeys } from "../../object-articulation/verifyHumanDrivenGripKeys";
import { prepareReadPreparedLimbFrame } from "../../prepared-track-sampling/prepareReadPreparedLimbFrame";
import { prepareReadPreparedScalar } from "../../prepared-track-sampling/prepareReadPreparedScalar";
import type { IHumanLimbKey } from "../IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "../IHumanLimbTrackKeys";
import { prepareHumanLimbTrackResult } from "../prepareHumanLimbTrackResult";
import type { IContactKey } from "./IContactKey";

interface IPushGrip extends Omit<
  Parameters<typeof verifyHumanDrivenGripKeys>[0],
  "track" | "body" | "keys"
> {
  keys: readonly IContactKey[];
}

/** Refit missed interior contacts once, then admit the entire displayed grip. */
export function refinePushGrip(
  props: IHumanLimbTrackKeys,
  grip: IPushGrip,
  offset: number,
  reach: (key: IContactKey) => IHumanLimbKey,
  sample?: (time: number) => IAutoMovieResult<IContactKey, IAutoMovieMotionError, null>,
): ReturnType<typeof prepareHumanLimbTrackResult> {
  const warnings: IAutoMovieMotionError[] = [];
  return fit(props.keys);

  function fit(
    keys: readonly IHumanLimbKey[],
    misses?: readonly IAutoMovieMotionError[],
    inserted?: ReadonlySet<number>,
  ): ReturnType<typeof prepareHumanLimbTrackResult> {
    const fitted: ReturnType<typeof prepareHumanLimbTrackResult> =
      prepareHumanLimbTrackResult({ ...props, keys });
    warnings.push(...(fitted.warnings ?? []));
    if (!fitted.success)
      return {
        ...fitted,
        errors: misses === undefined ? fitted.errors : [...misses, ...fitted.errors],
        warnings,
      };
    // MoveIt 2, cartesian_interpolator.cpp at 5399d2990c18. Check both
    // halves after inserting a key. The budget remains one refit, so a
    // remaining deviation is a refusal, never an unchecked interpolation.
    let checks: IPushGrip = grip;
    if (inserted !== undefined && sample !== undefined) {
      const observed: IContactKey[] = [];
      const freedoms: (IAutoMovieMotionContactFreedom | undefined)[] = [];
      for (const [i, key] of grip.keys.entries()) {
        const prior: IContactKey | undefined = grip.keys[i - 1];
        if (prior !== undefined &&
          (inserted.has(offset + prior.time) || inserted.has(offset + key.time))) {
          const middle: number = (prior.time + key.time) / 2;
          if (prior.time < middle && middle < key.time) {
            const result: ReturnType<typeof sample> = sample(middle);
            warnings.push(...(result.warnings ?? []));
            if (!result.success) return { ...result, warnings };
            observed.push(result.value);
            freedoms.push(grip.freedoms?.[i - 1]);
          }
        }
        observed.push(key);
        freedoms.push(grip.freedoms?.[i]);
      }
      checks = { ...grip, keys: observed, freedoms };
    }
    const contact: ReturnType<typeof verifyHumanDrivenGripKeys> =
      verifyHumanDrivenGripKeys({ ...checks, body: props.body, track: fitted.value }, offset);
    warnings.push(...(contact.warnings ?? []));
    if (contact.success) return { ...fitted, warnings };
    if (misses !== undefined) return { ...contact, warnings };

    // A missed stop needs another closure. Inserting keys beside it cannot
    // change the pose at the stop itself.
    const stops: Set<number> = new Set();
    for (const key of keys) stops.add(offset + key.time);
    const missed: Set<number> = new Set();
    for (const error of contact.errors) {
      const time: number | undefined = error.location?.filmTime;
      if (error.kind !== "reach" || time === undefined || stops.has(time))
        return { ...contact, warnings };
      missed.add(time);
    }
    const added: IHumanLimbKey[] = [];
    for (const key of grip.keys)
      if (missed.has(offset + key.time))
        added.push({ ...reach(key), type: "pass" });
    if (added.length === 0) return { ...contact, warnings };

    // Keep the accepted endpoint fits in carrier coordinates. Track angles
    // are stored in radians and the fitting seed uses degrees.
    const wrist: ReturnType<typeof prepareReadPreparedLimbFrame> =
      prepareReadPreparedLimbFrame(fitted.value);
    const swivel: (time: number) => number = prepareReadPreparedScalar(fitted.value.swivel);
    const twist: (time: number) => number = prepareReadPreparedScalar(fitted.value.twist);
    const retained: IHumanLimbKey[] = keys.map((key: IHumanLimbKey): IHumanLimbKey =>
      key.fitted !== undefined ? key : {
        ...key,
        fitted: {
          wrist: wrist(key.time),
          swivel: swivel(key.time) * 180 / Math.PI,
          twist: twist(key.time) * 180 / Math.PI,
        },
      },
    );
    for (const key of added) retained.push(key);
    // Reuse the missed film times without caching the midpoint samples.
    return fit(
      retained.sort((a: IHumanLimbKey, b: IHumanLimbKey): number => a.time - b.time),
      contact.errors,
      missed,
    );
  }
}
