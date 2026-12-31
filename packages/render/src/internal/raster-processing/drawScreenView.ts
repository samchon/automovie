import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRasterImage } from "@automovie/interface";

import type { IPngHighRange } from "./IPngHighRange";
import type { IPngTexels } from "./IPngTexels";
import { PQ } from "./PQ";
import { SCREEN_VIEW } from "./SCREEN_VIEW";
import { encodeSrgbByteWith } from "./encodeSrgbByteWith";

/** Linear light to BT.709 primaries, by rows (Rec. ITU-R BT.2087; P3 likewise). */
const TO_BT709: Readonly<
  Record<IPngHighRange["primaries"], readonly number[]>
> = {
  bt709: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  bt2020: [
    1.660491, -0.587641, -0.07285, -0.12455, 1.1329, -0.008349, -0.018151,
    -0.100579, 1.11873,
  ],
  "p3-d65": [
    1.224940, -0.224940, 0, -0.042057, 1.042057, 0, -0.019638, -0.078636,
    1.098274,
  ],
};

/** The weights of the primaries in luminance. */
const LUMINANCE: Readonly<
  Record<IPngHighRange["primaries"], readonly [number, number, number]>
> = {
  bt709: [0.2126, 0.7152, 0.0722],
  bt2020: [0.2627, 0.678, 0.0593],
  "p3-d65": [0.228975, 0.691739, 0.079287],
};

const DEFAULT_SCREEN_MATH: Readonly<{
  readonly pow: (base: number, exp: number) => number;
  readonly sqrt: (x: number) => number;
}> = {
  pow: AutoMovieGeometryMath.pow,
  sqrt: Math.sqrt,
};

/**
 * View a picture of high dynamic range on a normal screen: an sRGB picture
 * whose white is the light of a white page.
 *
 * The brightest channel of a pixel is brought from the grading peak down to
 * that white by the roll-off of BT.2390, which leaves everything below its knee
 * as it is, and the other two channels keep their share of it, so a bright
 * light keeps its hue. An HLG value first becomes the light of a display of the
 * same peak through the system gamma of 1.2. Light above the peak is white. A
 * colour outside sRGB is cut to its nearest channel value. Alpha stays.
 *
 * @reference Report ITU-R BT.2390-11, section 5.4.1; Rec. ITU-R BT.2100-2,
 *   table 5; Report ITU-R BT.2408-7, section 2.1.
 */
export function drawScreenView(
  { width, height, data }: IPngTexels,
  { transfer, primaries }: IPngHighRange,
  math: {
    readonly pow: (base: number, exp: number) => number;
    readonly sqrt: (x: number) => number;
  } = DEFAULT_SCREEN_MATH,
): IAutoMovieRasterImage {
  const deep: boolean = data instanceof Uint16Array;
  const top: number = deep ? 65_535 : 255;
  // -1 is a value that no sample has had yet.
  const light: Float64Array = new Float64Array(top + 1).fill(-1);
  /** The light of a sample value: of the display for PQ, of the scene for HLG. */
  function lightOf(code: number): number {
    let value: number = light[code]!;
    if (value < 0) {
      value =
        transfer === "pq"
          ? PQ.decode(code / top, math.pow)
          : decodeHlg(code / top);
      light[code] = value;
    }
    return value;
  }
  const [wr, wg, wb] = LUMINANCE[primaries];
  const matrix: readonly number[] = TO_BT709[primaries];

  // The roll-off, in values relative to the peak's.
  const scale: number = PQ.encode(SCREEN_VIEW.peak, math.pow);
  const target: number = PQ.encode(SCREEN_VIEW.white, math.pow) / scale;
  const knee: number = 1.5 * target - 0.5;
  let cappedLight: number = -1;
  /** What a pixel keeps of its light, by its brightest channel, in cd/m². */
  function shareOf(most: number): number {
    if (most <= 0) return 0;
    const value: number = Math.min(1, PQ.encode(most, math.pow) / scale);
    if (value === 1) {
      if (cappedLight < 0) cappedLight = PQ.decode(target * scale, math.pow);
      return cappedLight / (most * SCREEN_VIEW.white);
    }
    let rolled: number = value;
    if (value > knee) {
      const t: number = (value - knee) / (1 - knee);
      const square: number = t * t;
      const cube: number = square * t;
      rolled =
        (2 * cube - 3 * square + 1) * knee +
        (cube - 2 * square + t) * (1 - knee) +
        (3 * square - 2 * cube) * target;
    }
    return PQ.decode(rolled * scale, math.pow) / (most * SCREEN_VIEW.white);
  }
  // The brightest code of a PQ pixel decides its share, so each code is rolled off once.
  const shares: Float64Array = new Float64Array(
    transfer === "pq" ? top + 1 : 0,
  ).fill(-1);
  const pixels: Uint8ClampedArray<ArrayBuffer> = new Uint8ClampedArray(
    width * height * 4,
  );
  let prevR: number = -1;
  let prevG: number = -1;
  let prevB: number = -1;
  let outR: number = 0;
  let outG: number = 0;
  let outB: number = 0;
  for (let at: number = 0; at < data.length; at += 4) {
    const rawR: number = data[at]!;
    let rawG: number;
    let rawB: number;
    if (rawR === prevR) {
      rawG = data[at + 1]!;
      if (rawG === prevG) {
        rawB = data[at + 2]!;
        if (rawB === prevB) {
          pixels[at] = outR;
          pixels[at + 1] = outG;
          pixels[at + 2] = outB;
          pixels[at + 3] = deep ? data[at + 3]! >> 8 : data[at + 3]!;
          continue;
        }
      } else {
        rawB = data[at + 2]!;
      }
    } else {
      rawG = data[at + 1]!;
      rawB = data[at + 2]!;
    }
    prevR = rawR;
    prevG = rawG;
    prevB = rawB;
    let r: number = lightOf(rawR);
    let g: number = lightOf(rawG);
    let b: number = lightOf(rawB);
    if (transfer === "hlg") {
      const gain: number =
        SCREEN_VIEW.peak * math.pow(wr * r + wg * g + wb * b, 0.2);
      r *= gain;
      g *= gain;
      b *= gain;
    }
    let share: number;
    if (transfer === "hlg") share = shareOf(Math.max(r, g, b));
    else {
      const most: number = Math.max(rawR, rawG, rawB);
      if (shares[most]! < 0) shares[most] = shareOf(lightOf(most));
      share = shares[most]!;
    }
    r *= share;
    g *= share;
    b *= share;
    outR = encodeSrgbByteWith(
      Math.min(
        1,
        Math.max(0, matrix[0]! * r + matrix[1]! * g + matrix[2]! * b),
      ),
      math.sqrt,
    );
    outG = encodeSrgbByteWith(
      Math.min(
        1,
        Math.max(0, matrix[3]! * r + matrix[4]! * g + matrix[5]! * b),
      ),
      math.sqrt,
    );
    outB = encodeSrgbByteWith(
      Math.min(
        1,
        Math.max(0, matrix[6]! * r + matrix[7]! * g + matrix[8]! * b),
      ),
      math.sqrt,
    );
    pixels[at] = outR;
    pixels[at + 1] = outG;
    pixels[at + 2] = outB;
    pixels[at + 3] = deep ? data[at + 3]! >> 8 : data[at + 3]!;
  }
  return { width, height, pixels };
}

/** The scene light in [0, 1] of an HLG value. */
function decodeHlg(value: number): number {
  return value <= 0.5
    ? (value * value) / 3
    : (AutoMovieGeometryMath.exp((value - 0.55991073) / 0.17883277) + 0.28466892) / 12;
}
