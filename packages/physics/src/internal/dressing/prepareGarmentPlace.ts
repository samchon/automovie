import type { IAutoMovieGarmentCoverage } from "@automovie/interface";

/**
 * Tell in binary64 whether a cloth triangle covers nothing or all of a skin face.
 *
 * The normal of the face, a height over it, the side of an edge and the weight of a corner are
 * sums of products of two, three and four differences of coordinates. With `A` the largest
 * difference within the face, `E` within the cloth and `D` between both, their terms sum up to at
 * most `2A²`, `6A²D` and `12A²ED`, and each has fewer than twenty roundings of 2^-53 behind it. So
 * they err by less than 2^-44 of `A²`, `A²D` and `A²ED`. A value nearer to its limit than
 * that is unsure, and so is every size whose products could run out of the range of binary64.
 *
 * @returns "none" beside the face or out of its standoff, "all" over the whole face within it,
 *   and "unsure" where only a cut can tell.
 */
export function prepareGarmentPlace(
  skin: readonly number[],
  { minimum, maximum }: IAutoMovieGarmentCoverage["standoff"],
): (cloth: readonly number[]) => "none" | "all" | "unsure" {
  const ax: number = skin[0]!;
  const ay: number = skin[1]!;
  const az: number = skin[2]!;
  const bx: number = skin[3]!;
  const by: number = skin[4]!;
  const bz: number = skin[5]!;
  const cx: number = skin[6]!;
  const cy: number = skin[7]!;
  const cz: number = skin[8]!;
  const ux: number = bx - ax;
  const uy: number = by - ay;
  const uz: number = bz - az;
  const vx: number = cx - ax;
  const vy: number = cy - ay;
  const vz: number = cz - az;
  const nx: number = uy * vz - uz * vy;
  const ny: number = uz * vx - ux * vz;
  const nz: number = ux * vy - uy * vx;
  const size: number = Math.max(
    Math.abs(ux),
    Math.abs(uy),
    Math.abs(uz),
    Math.abs(vx),
    Math.abs(vy),
    Math.abs(vz),
  );
  const square: number = size * size;
  const length: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
  // The standoff as heights over the unnormalized normal, on both sides of their rounding.
  const short: number = length - ROUNDING * square;
  const long: number = length + ROUNDING * square;
  const low: number = minimum * long * (1 + ROUNDING);
  const lowest: number = minimum * short * (1 - ROUNDING);
  const high: number = maximum * short * (1 - ROUNDING);
  const highest: number = maximum * long * (1 + ROUNDING);

  return (cloth) => {
    let below: number = 0;
    let above: number = 0;
    let whole: boolean = true;
    for (let i: number = 0; i < 9; i += 3) {
      const px: number = cloth[i]!;
      const py: number = cloth[i + 1]!;
      const pz: number = cloth[i + 2]!;
      const j: number = i === 6 ? 0 : i + 3;
      const k: number = i === 0 ? 6 : i - 3;
      const ex: number = cloth[j]! - px;
      const ey: number = cloth[j + 1]! - py;
      const ez: number = cloth[j + 2]! - pz;
      const fx: number = cloth[k]! - px;
      const fy: number = cloth[k + 1]! - py;
      const fz: number = cloth[k + 2]! - pz;
      const gx: number = ax - px;
      const gy: number = ay - py;
      const gz: number = az - pz;
      const hx: number = bx - px;
      const hy: number = by - py;
      const hz: number = bz - pz;
      const kx: number = cx - px;
      const ky: number = cy - py;
      const kz: number = cz - pz;
      const edge: number = Math.max(
        Math.abs(ex),
        Math.abs(ey),
        Math.abs(ez),
        Math.abs(fx),
        Math.abs(fy),
        Math.abs(fz),
      );
      const away: number = Math.max(
        Math.abs(gx),
        Math.abs(gy),
        Math.abs(gz),
        Math.abs(hx),
        Math.abs(hy),
        Math.abs(hz),
        Math.abs(kx),
        Math.abs(ky),
        Math.abs(kz),
      );
      const resolved: boolean = square > LEAST && square * edge > LEAST && square * edge * edge > LEAST &&
        square * edge * away > LEAST && square * edge * (edge + away) < MOST;
      if (!resolved) return "unsure";

      const height: number = -(nx * gx + ny * gy + nz * gz);
      const slack: number = ROUNDING * square * away;
      if (height + slack < lowest) ++below;
      else if (height - slack > highest) ++above;
      whole = whole && height - slack > low && height + slack < high;

      // The way into the cloth across this edge, within the plane of the face.
      const ix: number = ny * ez - nz * ey;
      const iy: number = nz * ex - nx * ez;
      const iz: number = nx * ey - ny * ex;
      const third: number = ix * fx + iy * fy + iz * fz;
      const error: number = ROUNDING * square * edge * edge;
      const side: 1 | -1 | 0 = third > error ? 1 : third < -error ? -1 : 0;
      if (!side) return "unsure";
      const over: number = ROUNDING * square * edge * away;
      const first: number = side * (ix * gx + iy * gy + iz * gz);
      const second: number = side * (ix * hx + iy * hy + iz * hz);
      const last: number = side * (ix * kx + iy * ky + iz * kz);
      if (first < -over && second < -over && last < -over) return "none";
      whole = whole && first > over && second > over && last > over;
    }
    if (below === 3 || above === 3) return "none";
    return whole ? "all" : "unsure";
  };
}

/** 2^-44, as the bound of the values above. */
const ROUNDING: number = 1 / 17_592_186_044_416;

/** Sizes between which no product of the values above underflows or overflows. */
const LEAST: number = 1e-200;
const MOST: number = 1e200;
