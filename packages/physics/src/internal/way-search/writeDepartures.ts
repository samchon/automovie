import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IWayKey } from "./IWayKey";

/** Write each departure as cubic pieces over seconds, as `readDeparture` reads it. All curves share their times. */
export function writeDepartures(
  keys: readonly IWayKey[],
): readonly IAutoMovieStagedCurve[] {
  const times: Float64Array = Float64Array.from(keys, ({ second }) => second);
  return Array.from(
    keys[0]!.departures,
    (_, k): IAutoMovieStagedCurve => ({
      kind: "scalar",
      width: 1,
      times,
      coefficients: Float64Array.from(
        keys.slice(1).flatMap(({ departures, second }, piece) => {
          const from: IWayKey = keys[piece]!;
          const span: number = second - from.second;
          const change: number = departures[k]! - from.departures[k]!;
          return [
            from.departures[k]!,
            0,
            (3 * change) / (span * span),
            (-2 * change) / (span * span * span),
          ];
        }),
      ),
    }),
  );
}
