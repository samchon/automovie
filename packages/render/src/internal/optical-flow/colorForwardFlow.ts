import type { IAutoMovieRasterImage } from "@automovie/interface";

import { FLOW_UNKNOWN } from "./FLOW_UNKNOWN";

/**
 * Draw a flow on the Middlebury colour wheel (Baker et al., "A Database and
 * Evaluation Methodology for Optical Flow", ICCV 2007), ported from RAFT's
 * `core/utils/flow_viz.py` (`make_colorwheel`, `flow_uv_to_colors`,
 * `flow_to_image`; MIT, Tom Runia 2018; RAFT commit
 * 2888e15a51fa41140771d3f498ed8023cff098d1).
 *
 * Each pixel's motion is divided by the largest known motion plus `1e-5`;
 * its direction picks a hue on the 55-colour wheel, interpolated between
 * neighbouring entries, and its length fades the hue toward white at rest.
 * `flow_to_image` normalizes over every pixel; here only known pixels set the
 * largest motion, and an unknown pixel is drawn black, because `1e10` would
 * otherwise flatten every known motion to white.
 *
 * @param flow Float pairs, `x` right and `y` down, from the top-left.
 * @returns Top-down opaque RGBA.
 */
export function colorForwardFlow(
  flow: Float32Array,
  width: number,
  height: number,
): IAutoMovieRasterImage {
  const wheel: number[][] = makeColorWheel();
  const ncols: number = wheel.length;
  let largest: number = 0;
  for (let at: number = 0; at < width * height; ++at) {
    const u: number = flow[at * 2]!, v: number = flow[at * 2 + 1]!;
    if (u === FLOW_UNKNOWN) continue;
    largest = Math.max(largest, Math.sqrt(u * u + v * v));
  }
  const scale: number = largest + 1e-5;
  const pixels: Uint8ClampedArray = new Uint8ClampedArray(width * height * 4);
  for (let at: number = 0; at < width * height; ++at) {
    pixels[at * 4 + 3] = 255;
    const u0: number = flow[at * 2]!;
    if (u0 === FLOW_UNKNOWN) continue;
    const u: number = u0 / scale, v: number = flow[at * 2 + 1]! / scale;
    const rad: number = Math.sqrt(u * u + v * v);
    const a: number = Math.atan2(-v, -u) / Math.PI;
    const fk: number = ((a + 1) / 2) * (ncols - 1);
    const k0: number = Math.floor(fk);
    const k1: number = k0 + 1 === ncols ? 0 : k0 + 1;
    const f: number = fk - k0;
    for (let i: number = 0; i < 3; ++i) {
      const col0: number = wheel[k0]![i]! / 255;
      const col1: number = wheel[k1]![i]! / 255;
      let col: number = (1 - f) * col0 + f * col1;
      col = rad <= 1 ? 1 - rad * (1 - col) : col * 0.75;
      pixels[at * 4 + i] = Math.floor(255 * col);
    }
  }
  return { width, height, pixels };
}

/** `make_colorwheel`: 55 RGB entries over six hue segments. */
function makeColorWheel(): number[][] {
  const RY: number = 15, YG: number = 6, GC: number = 4;
  const CB: number = 11, BM: number = 13, MR: number = 6;
  const wheel: number[][] = [];
  for (let i: number = 0; i < RY; ++i)
    wheel.push([255, Math.floor((255 * i) / RY), 0]);
  for (let i: number = 0; i < YG; ++i)
    wheel.push([255 - Math.floor((255 * i) / YG), 255, 0]);
  for (let i: number = 0; i < GC; ++i)
    wheel.push([0, 255, Math.floor((255 * i) / GC)]);
  for (let i: number = 0; i < CB; ++i)
    wheel.push([0, 255 - Math.floor((255 * i) / CB), 255]);
  for (let i: number = 0; i < BM; ++i)
    wheel.push([Math.floor((255 * i) / BM), 0, 255]);
  for (let i: number = 0; i < MR; ++i)
    wheel.push([255, 0, 255 - Math.floor((255 * i) / MR)]);
  return wheel;
}
