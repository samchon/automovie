import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IWayCurve } from "./IWayCurve";

/** Write each departure as cubic pieces over seconds. All curves share their times. */
export function writeDepartures(
  { loads, square, cube }: IWayCurve,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve[] {
  const span: number = end - start;
  const knots: readonly number[] = [
    0,
    ...new Set(loads.map(({ share }) => share)),
  ];
  const times: Float64Array = Float64Array.of(
    ...knots.map((share) => start + span * share),
    end,
  );
  return [...square].map((bend, freedom): IAutoMovieStagedCurve => {
    const coefficients: Float64Array = new Float64Array(4 * knots.length);
    for (const [piece, share] of knots.entries()) {
      const twist: number = cube[freedom]!;
      let value: number = share ** 2 * (bend + share * twist);
      let rate: number = share * (2 * bend + 3 * share * twist);
      let half: number = bend + 3 * share * twist;
      let sixth: number = twist;
      for (const load of loads) {
        if (load.share > share) break;
        const past: number = share - load.share;
        const jump: number = load.jump[freedom]!;
        value += (jump * past ** 2 * past) / 6;
        rate += (jump * past ** 2) / 2;
        half += (jump * past) / 2;
        sixth += jump / 6;
      }
      coefficients.set(
        [value, rate / span, half / span ** 2, sixth / (span ** 2 * span)],
        4 * piece,
      );
    }
    return { kind: "scalar", width: 1, times, coefficients };
  });
}
