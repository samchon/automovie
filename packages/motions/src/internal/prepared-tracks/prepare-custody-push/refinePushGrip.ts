import type { IAutoMovieMotionError } from "@automovie/interface";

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
): ReturnType<typeof prepareHumanLimbTrackResult> {
  const warnings: IAutoMovieMotionError[] = [];
  return fit(props.keys);

  function fit(
    keys: readonly IHumanLimbKey[],
    misses?: readonly IAutoMovieMotionError[],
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
    const contact: ReturnType<typeof verifyHumanDrivenGripKeys> =
      verifyHumanDrivenGripKeys({ ...grip, body: props.body, track: fitted.value }, offset);
    warnings.push(...(contact.warnings ?? []));
    if (contact.success) return { ...fitted, warnings };
    if (misses !== undefined) return { ...contact, warnings };

    // A missed stop needs another closure. Inserting keys beside it cannot
    // change the pose at the stop itself.
    const stops: Set<number> = new Set(keys.map(({ time }): number => offset + time));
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
    const retained: IHumanLimbKey[] = keys.map((key): IHumanLimbKey =>
      key.fitted !== undefined ? key : {
        ...key,
        fitted: {
          wrist: wrist(key.time),
          swivel: swivel(key.time) * 180 / Math.PI,
          twist: twist(key.time) * 180 / Math.PI,
        },
      },
    );
    return fit(
      retained.concat(added).sort((a, b): number => a.time - b.time),
      contact.errors,
    );
  }
}
