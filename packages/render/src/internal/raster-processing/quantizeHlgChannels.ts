import { AutoMovieGeometryMath } from "@automovie/geometry";

import { evaluateHlgOetfHermite } from "./evaluateHlgOetfHermite";
import { evaluateNegSixthHermite } from "./evaluateNegSixthHermite";

/**
 * Half-integer tie guard in 16-bit code units. The combined Hermite error on
 * `[0, 1]` is `< 4e-9` (`< 2.63e-4` code steps); any scaled value farther than
 * `TIE_MARGIN` from `k + 0.5` is proved to round identically to exact BT.2100-2.
 */
const TIE_MARGIN: number = 1e-3;

/**
 * Quantize display-normalized HLG channels `(dr, dg, db)` with luminance `yd > 0`
 * into 16-bit codes, sharing at most one exact `yd^(-1/6)` fallback gain across
 * all channels that land within `TIE_MARGIN` of a half-integer code boundary.
 */
export function quantizeHlgChannels(
  dr: number,
  dg: number,
  db: number,
  yd: number,
  neutral: boolean,
  exactMath: {
    readonly pow: (base: number, exp: number) => number;
    readonly log: (x: number) => number;
  } = AutoMovieGeometryMath,
): readonly [number, number, number] {
  const hermiteGain: number = evaluateNegSixthHermite(yd);
  let exactGain: number = -1;
  const quantizeOne = (channel: number): number => {
    const signal: number = Math.min(1, channel * hermiteGain);
    const scaled: number = evaluateHlgOetfHermite(signal) * 65_535;
    const dist: number = scaled - Math.floor(scaled) - 0.5;
    if (dist < -TIE_MARGIN || dist > TIE_MARGIN) return Math.round(scaled);
    if (exactGain < 0) exactGain = exactMath.pow(yd, -1 / 6);
    return Math.round(
      encodeHlgExact(Math.min(1, channel * exactGain), exactMath) * 65_535,
    );
  };
  if (neutral) {
    const code: number = quantizeOne(dr);
    return [code, code, code];
  }
  return [quantizeOne(dr), quantizeOne(dg), quantizeOne(db)];
}

/** Rec. ITU-R BT.2100-2 Table 5 HLG opto-electronic transfer function. */
function encodeHlgExact(
  signal: number,
  exactMath: { readonly log: (x: number) => number },
): number {
  if (signal <= 0) return 0;
  if (signal <= 1 / 12) return Math.sqrt(3 * signal);
  return 0.17883277 * exactMath.log(12 * signal - 0.28466892) + 0.55991073;
}
