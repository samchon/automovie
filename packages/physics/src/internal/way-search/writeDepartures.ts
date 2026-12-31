import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IWayKey } from "./IWayKey";

/**
 * Write each departure as cubic pieces over seconds, as `readDeparture` reads it.
 *
 * A freedom stores the key times at which its value changes. A key inside a run of
 * one value is left out, since the pieces on both its sides are that constant and
 * one piece over the run reads the same. Freedoms that keep every key share the
 * times, and those that never leave zero share one two-knot zero piece over
 * `[start, end]`.
 */
export function writeDepartures(
  keys: readonly IWayKey[],
): readonly IAutoMovieStagedCurve[] {
  const times: Float64Array = Float64Array.from(keys, ({ second }) => second);
  const stillTimes: Float64Array = Float64Array.of(
    keys[0]!.second,
    keys[keys.length - 1]!.second,
  );
  const stillCoefficients: Float64Array = new Float64Array(4);
  return Array.from(
    keys[0]!.departures,
    (_, k): IAutoMovieStagedCurve => {
      let changed: boolean = false;
      for (let i: number = 0; i < keys.length; ++i) {
        const value: number = keys[i]!.departures[k]!;
        if (value !== 0) {
          changed = true;
          break;
        }
      }
      if (!changed) {
        return {
          kind: "scalar",
          width: 1,
          times: stillTimes,
          coefficients: stillCoefficients,
        };
      }
      const kept: IWayKey[] = keys.filter(
        ({ departures }, i) =>
          i === 0 ||
          i === keys.length - 1 ||
          departures[k] !== keys[i - 1]!.departures[k] ||
          departures[k] !== keys[i + 1]!.departures[k],
      );
      const pieceCount: number = kept.length - 1;
      const coefficients: Float64Array = new Float64Array(4 * pieceCount);
      for (let piece: number = 0; piece < pieceCount; ++piece) {
        const from: IWayKey = kept[piece]!;
        const to: IWayKey = kept[piece + 1]!;
        const span: number = to.second - from.second;
        const startValue: number = from.departures[k]!;
        const change: number = to.departures[k]! - startValue;
        const at: number = 4 * piece;
        coefficients[at] = startValue;
        coefficients[at + 1] = 0;
        coefficients[at + 2] = (3 * change) / (span * span);
        coefficients[at + 3] = (-2 * change) / (span * span * span);
      }
      return {
        kind: "scalar",
        width: 1,
        times:
          kept.length === keys.length
            ? times
            : Float64Array.from(kept, ({ second }) => second),
        coefficients,
      };
    },
  );
}
