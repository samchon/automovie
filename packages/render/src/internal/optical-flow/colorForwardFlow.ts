import { AutoMovieGeometryMath } from "@automovie/geometry";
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
 * @reference [RAFT](https://github.com/princeton-vl/RAFT): the colour wheel of a flow
 * @param flow Float pairs, `x` right and `y` down, from the top-left.
 * @returns Top-down opaque RGBA.
 */
export function colorForwardFlow(
  flow: Float32Array,
  width: number,
  height: number,
): IAutoMovieRasterImage {
  const wheel: Float64Array = makeColorWheel();
  const ncols: number = wheel.length / 3;
  const count: number = width * height;
  let largestSq: number = 0;
  for (let at: number = 0; at < count; ++at) {
    const fAt: number = at * 2;
    const u: number = flow[fAt]!;
    if (u === FLOW_UNKNOWN) continue;
    const v: number = flow[fAt + 1]!;
    const sq: number = u * u + v * v;
    if (sq > largestSq) largestSq = sq;
  }
  const scale: number = Math.sqrt(largestSq) + 1e-5;
  const pixels: Uint8ClampedArray = new Uint8ClampedArray(count * 4);
  for (let at: number = 0; at < count; ++at) {
    const pAt: number = at * 4;
    pixels[pAt + 3] = 255;
    const fAt: number = at * 2;
    const u0: number = flow[fAt]!;
    if (u0 === FLOW_UNKNOWN) continue;
    const u: number = u0 / scale;
    const v: number = flow[fAt + 1]! / scale;
    const rad: number = Math.sqrt(u * u + v * v);
    const a: number = AutoMovieGeometryMath.atan2(-v, -u) / Math.PI;
    const fk: number = ((a + 1) / 2) * (ncols - 1);
    const k0: number = Math.floor(fk);
    const k1: number = k0 + 1 === ncols ? 0 : k0 + 1;
    const f: number = fk - k0;
    const o0: number = k0 * 3;
    const o1: number = k1 * 3;
    const oneMinusF: number = 1 - f;
    let c0: number = oneMinusF * wheel[o0]! + f * wheel[o1]!;
    let c1: number = oneMinusF * wheel[o0 + 1]! + f * wheel[o1 + 1]!;
    let c2: number = oneMinusF * wheel[o0 + 2]! + f * wheel[o1 + 2]!;
    if (rad <= 1) {
      c0 = 1 - rad * (1 - c0);
      c1 = 1 - rad * (1 - c1);
      c2 = 1 - rad * (1 - c2);
    } else {
      c0 = c0 * 0.75;
      c1 = c1 * 0.75;
      c2 = c2 * 0.75;
    }
    pixels[pAt] = Math.floor(255 * c0);
    pixels[pAt + 1] = Math.floor(255 * c1);
    pixels[pAt + 2] = Math.floor(255 * c2);
  }
  return { width, height, pixels };
}

/** `make_colorwheel`: 55 unit-scaled RGB entries over six hue segments. */
function makeColorWheel(): Float64Array {
  const RY: number = 15, YG: number = 6, GC: number = 4;
  const CB: number = 11, BM: number = 13, MR: number = 6;
  const wheel: Float64Array = new Float64Array(
    (RY + YG + GC + CB + BM + MR) * 3,
  );
  let at: number = 0;
  for (let i: number = 0; i < RY; ++i) {
    wheel[at++] = 1;
    wheel[at++] = Math.floor((255 * i) / RY) / 255;
    wheel[at++] = 0;
  }
  for (let i: number = 0; i < YG; ++i) {
    wheel[at++] = (255 - Math.floor((255 * i) / YG)) / 255;
    wheel[at++] = 1;
    wheel[at++] = 0;
  }
  for (let i: number = 0; i < GC; ++i) {
    wheel[at++] = 0;
    wheel[at++] = 1;
    wheel[at++] = Math.floor((255 * i) / GC) / 255;
  }
  for (let i: number = 0; i < CB; ++i) {
    wheel[at++] = 0;
    wheel[at++] = (255 - Math.floor((255 * i) / CB)) / 255;
    wheel[at++] = 1;
  }
  for (let i: number = 0; i < BM; ++i) {
    wheel[at++] = Math.floor((255 * i) / BM) / 255;
    wheel[at++] = 0;
    wheel[at++] = 1;
  }
  for (let i: number = 0; i < MR; ++i) {
    wheel[at++] = 1;
    wheel[at++] = 0;
    wheel[at++] = (255 - Math.floor((255 * i) / MR)) / 255;
  }
  return wheel;
}
