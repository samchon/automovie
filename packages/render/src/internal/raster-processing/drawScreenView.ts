import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRasterImage } from "@automovie/interface";

import type { IPngHighRange } from "./IPngHighRange";
import type { IPngTexels } from "./IPngTexels";
import { PQ } from "./PQ";
import { SCREEN_VIEW } from "./SCREEN_VIEW";
import { encodeSrgbByte } from "./encodeSrgbByte";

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
): IAutoMovieRasterImage {
  const deep: boolean = data instanceof Uint16Array;
  const top: number = deep ? 65_535 : 255;
  // -1 is a value that no sample has had yet.
  const light: Float64Array = new Float64Array(top + 1).fill(-1);
  /** The light of a sample value: of the display for PQ, of the scene for HLG. */
  function lightOf(code: number): number {
    let value: number = light[code]!;
    if (value < 0) {
      value = transfer === "pq" ? PQ.decode(code / top) : decodeHlg(code / top);
      light[code] = value;
    }
    return value;
  }
  const [wr, wg, wb] = LUMINANCE[primaries];
  const matrix: readonly number[] = TO_BT709[primaries];

  // The roll-off, in values relative to the peak's.
  const scale: number = PQ.encode(SCREEN_VIEW.peak);
  const target: number = PQ.encode(SCREEN_VIEW.white) / scale;
  const knee: number = 1.5 * target - 0.5;
  /** What a pixel keeps of its light, by its brightest channel, in cd/m². */
  function shareOf(most: number): number {
    if (most <= 0) return 0;
    const value: number = Math.min(1, PQ.encode(most) / scale);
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
    return PQ.decode(rolled * scale) / (most * SCREEN_VIEW.white);
  }
  // The brightest code of a PQ pixel decides its share, so each code is rolled off once.
  const shares: Float64Array = new Float64Array(transfer === "pq" ? top + 1 : 0).fill(
    -1,
  );
  const pixels: Uint8ClampedArray<ArrayBuffer> = new Uint8ClampedArray(
    width * height * 4,
  );
  for (let at: number = 0; at < data.length; at += 4) {
    let r: number = lightOf(data[at]!);
    let g: number = lightOf(data[at + 1]!);
    let b: number = lightOf(data[at + 2]!);
    if (transfer === "hlg") {
      const gain: number =
        SCREEN_VIEW.peak *
          AutoMovieGeometryMath.pow(wr * r + wg * g + wb * b, 0.2);
      r *= gain;
      g *= gain;
      b *= gain;
    }
    let share: number;
    if (transfer === "hlg") share = shareOf(Math.max(r, g, b));
    else {
      const most: number = Math.max(data[at]!, data[at + 1]!, data[at + 2]!);
      if (shares[most]! < 0) shares[most] = shareOf(lightOf(most));
      share = shares[most]!;
    }
    r *= share;
    g *= share;
    b *= share;
    for (let channel: number = 0; channel < 3; ++channel)
      pixels[at + channel] = encodeSrgbByte(
        Math.min(
          1,
          Math.max(
            0,
            matrix[channel * 3]! * r +
              matrix[channel * 3 + 1]! * g +
              matrix[channel * 3 + 2]! * b,
          ),
        ),
      );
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
