import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IGripKey } from "../../object-articulation/admit-human-driven-grip-keys/IGripKey";
import { verifyHumanDrivenGripKeys } from "../../object-articulation/verifyHumanDrivenGripKeys";
import { prepareReadPreparedLimbFrame } from "../../prepared-track-sampling/prepareReadPreparedLimbFrame";
import { prepareReadPreparedScalar } from "../../prepared-track-sampling/prepareReadPreparedScalar";
import type { IHumanLimbKey } from "../IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "../IHumanLimbTrackKeys";
import { prepareHumanLimbTrackResult } from "../prepareHumanLimbTrackResult";
import type { IContactKey } from "./IContactKey";
import { inspectPushGrip } from "./inspectPushGrip";

/** Fit peak deviations first and admit the entire displayed grip after each change. */
export function refinePushGrip(
  props: IHumanLimbTrackKeys,
  grip: IPushGrip<IContactKey>,
  offset: number,
  reach: (key: IContactKey) => IHumanLimbKey,
  sample?: (
    time: number,
  ) => IAutoMovieResult<IGripKey, IAutoMovieMotionError, null>,
  fitTrack: typeof prepareHumanLimbTrackResult = prepareHumanLimbTrackResult,
): ReturnType<typeof prepareHumanLimbTrackResult> {
  const warnings: IAutoMovieMotionError[] = [];
  return fit(props.keys);

  function fit(
    keys: readonly IHumanLimbKey[],
    misses?: readonly IAutoMovieMotionError[],
    inserted?: ReadonlySet<number>,
    pending?: readonly IHumanLimbKey[],
    sampled: IPushGrip = grip,
  ): ReturnType<typeof prepareHumanLimbTrackResult> {
    const fitted: ReturnType<typeof prepareHumanLimbTrackResult> =
      fitTrack({ ...props, keys });
    warnings.push(...(fitted.warnings ?? []));
    if (!fitted.success)
      return {
        ...fitted,
        errors: misses === undefined ? fitted.errors : [...misses, ...fitted.errors],
        warnings,
      };
    // MoveIt 2, cartesian_interpolator.cpp at 5399d2990c18. Check both
    // halves of every missed interval, including the ones whose fit was
    // deferred. Keep these observations for the full correction if needed.
    let checks: IPushGrip = sampled;
    if (inserted !== undefined && sample !== undefined) {
      const observed: IGripKey[] = [];
      const freedoms: (IAutoMovieMotionContactFreedom | undefined)[] = [];
      for (const [i, key] of sampled.keys.entries()) {
        const prior: IGripKey | undefined = sampled.keys[i - 1];
        if (prior !== undefined &&
          (inserted.has(offset + prior.time) ||
            inserted.has(offset + key.time))) {
          const middle: number = (prior.time + key.time) / 2;
          if (prior.time < middle && middle < key.time) {
            const result: ReturnType<typeof sample> = sample(middle);
            warnings.push(...(result.warnings ?? []));
            if (!result.success) return { ...result, warnings };
            observed.push(result.value);
            freedoms.push(sampled.freedoms?.[i - 1]);
          }
        }
        observed.push(key);
        freedoms.push(sampled.freedoms?.[i]);
      }
      checks = { ...grip, keys: observed, freedoms };
    }
    // The nominal socket can leave its allowed set and return between two
    // observed poses, even when neither original pose required a repair.
    // Ask the actual moving underlay and the displayed arm at those times.
    const freedom = grip.freedoms?.[0];
    const witnesses = new Map<number, IGripKey>();
    if (sample && grip.materialize && (freedom === undefined || freedom.type === "fixed" ||
      freedom.type === "cylinder") && grip.freedoms?.every((value) => value === freedom) !== false) {
      const inspect = inspectPushGrip(fitted.value, grip, freedom);
      const keys: IGripKey[] = [];
      const freedoms: (IAutoMovieMotionContactFreedom | undefined)[] = [];
      for (const [index, key] of checks.keys.entries()) {
        const prior = checks.keys[index - 1];
        if (prior) {
          const found = inspect(prior.time, key.time);
          if (found && prior.time < found.time && found.time < key.time) {
            const result = sample(found.time);
            warnings.push(...(result.warnings ?? []));
            if (!result.success) return { ...result, warnings };
            witnesses.set(offset + found.time, result.value);
            keys.push(result.value);
            freedoms.push(freedom);
          }
        }
        keys.push(key);
        freedoms.push(freedom);
      }
      if (witnesses.size !== 0) checks = { ...checks, keys, freedoms };
    }
    const errors = new Map<number, number>();
    const contact: ReturnType<typeof verifyHumanDrivenGripKeys> =
      verifyHumanDrivenGripKeys(
        { ...checks, body: props.body, track: fitted.value },
        offset,
        misses === undefined
          ? (index: number, ratio: number): void => {
              errors.set(checks.keys[index]!.time, ratio);
            }
          : undefined,
      );
    warnings.push(...(contact.warnings ?? []));
    if (contact.success) return { ...fitted, warnings };
    if (misses !== undefined && !pending?.length)
      return { ...contact, warnings };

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
    // AutoKnots (Vitenti et al., 2024): resolve the largest task-space
    // error within each failed run. Only retained or fixed wrists have
    // independent fits. A straight elbow can depend on its neighbours.
    const added: IHumanLimbKey[] = [];
    const deferred: IHumanLimbKey[] = [];
    for (const [time, key] of witnesses)
      if (missed.has(time))
        added.push({ ...reach(grip.materialize!(key)), type: "pass" });
    if (pending !== undefined) added.push(...pending);
    else for (let i: number = 0; i < grip.keys.length;) {
      if (!missed.has(offset + grip.keys[i]!.time)) {
        ++i;
        continue;
      }
      const from: number = i;
      let peak: number = i;
      while (i < grip.keys.length && missed.has(offset + grip.keys[i]!.time)) {
        if (
          errors.get(grip.keys[i]!.time)! >
          errors.get(grip.keys[peak]!.time)!
        )
          peak = i;
        ++i;
      }
      for (let j: number = from; j < i; ++j) {
        const key: IHumanLimbKey = { ...reach(grip.keys[j]!), type: "pass" };
        // Fit tied maxima together so a plateau needs only one correction.
        if (errors.get(grip.keys[j]!.time) === errors.get(grip.keys[peak]!.time) ||
            (!key.retainFittedWrist && !key.fixedWrist)) added.push(key);
        else deferred.push(key);
      }
    }
    if (added.length === 0) return { ...contact, warnings };

    // Keep the accepted endpoint fits in carrier coordinates. Track angles
    // are stored in radians and the fitting seed uses degrees.
    const wrist: ReturnType<typeof prepareReadPreparedLimbFrame> =
      prepareReadPreparedLimbFrame(fitted.value);
    const swivel: (time: number) => number = prepareReadPreparedScalar(
      fitted.value.swivel,
    );
    const twist: (time: number) => number = prepareReadPreparedScalar(
      fitted.value.twist,
    );
    const retained: IHumanLimbKey[] = keys.map(
      (key: IHumanLimbKey): IHumanLimbKey =>
        key.fitted !== undefined
          ? key
          : {
              ...key,
              fitted: {
                wrist: wrist(key.time),
                swivel: swivel(key.time) * 180 / Math.PI,
                twist: twist(key.time) * 180 / Math.PI,
              },
            },
    );
    for (const key of added) retained.push(key);
    // A failed sparse curve falls back to the original set of fits. The
    // retained peaks and original stops are never solved a second time.
    return fit(
      retained.sort(
        (a: IHumanLimbKey, b: IHumanLimbKey): number => a.time - b.time,
      ),
      misses ?? contact.errors,
      pending === undefined ? missed : undefined,
      deferred.length === 0 ? undefined : deferred,
      checks,
    );
  }
}

interface IPushGrip<Key extends IGripKey = IGripKey> extends Omit<
  Parameters<typeof verifyHumanDrivenGripKeys>[0],
  "track" | "body" | "keys"
> {
  keys: readonly Key[];
  /** Reconstruct a newly discovered handle key only if its displayed grip misses. */
  materialize?: (sample: IGripKey) => IContactKey;
}
