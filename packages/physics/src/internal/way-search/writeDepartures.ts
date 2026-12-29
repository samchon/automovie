import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IWayKey } from "./IWayKey";

/**
 * Write each departure as cubic pieces over seconds, as `readDeparture` reads it.
 *
 * Changed freedoms share the full key times; unchanged zero freedoms store a single
 * two-knot zero piece over `[start, end]` instead of repeating zero cubic pieces.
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
  const pieceCount: number = keys.length - 1;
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
      const coefficients: Float64Array = new Float64Array(4 * pieceCount);
      for (let piece: number = 0; piece < pieceCount; ++piece) {
        const from: IWayKey = keys[piece]!;
        const to: IWayKey = keys[piece + 1]!;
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
        times,
        coefficients,
      };
    },
  );
}
