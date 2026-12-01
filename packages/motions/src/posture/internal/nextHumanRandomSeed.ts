import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";

/*
 * The next local seed of OMPL's seed generator (`RNGSeedGenerator::nextSeed`,
 * github.com/ompl/ompl src/ompl/util/src/RandomNumbers.cpp at commit
 * 340bd214be6e87fe758a75e04203d665429b020f, BSD-3-Clause, Copyright (c) 2008,
 * Willow Garage, Inc.): a uniform integer on [1, 1000000000] by libc++'s
 * `uniform_int_distribution` over the `std::ranlux24_base` engine, ported from
 * libc++ (github.com/llvm/llvm-project
 * libcxx/include/__random/subtract_with_carry_engine.h, `operator()`, and
 * libcxx/include/__random/uniform_int_distribution.h,
 * `__independent_bits_engine` and `uniform_int_distribution::operator()`, at
 * commit 93b1f81e03ef4c717a9d222b46f78c38bcff0a3f, Apache-2.0 WITH
 * LLVM-exception).
 * Parameter state: The generator (`createHumanRandomSeeds`), advanced.
 * Returns: The seed.
 */
export function nextHumanRandomSeed(state: IHumanRandomSeedsState): number {
  const lower: number = 1;
  const upper: number = 1000000000;
  const rp: number = upper - lower + 1;

  // w: the bits the range needs, one more where it is not a power of two.
  const dt: number = 32;
  let w: number = dt - Math.clz32(rp) - 1;
  if ((rp & (0xffffffff >>> (dt - w))) !== 0) ++w;
  let u: number;
  do u = independentBits(state, w);
  while (u >= rp);
  return u + lower;
}

/*
 * The engine's range, 2^24 (`w` = 24 bits).
 */
const TWO24: number = 16777216;

/*
 * Libc++'s `__independent_bits_engine` over the engine (its range 2^24) for a
 * 32-bit result of `w` bits: `n` draws of `w0` bits each (the last `n - n0`
 * of `w0 + 1`), each draw rejected above the largest multiple of its width.
 */
function independentBits(state: IHumanRandomSeedsState, w: number): number {
  const rRange: number = TWO24;
  const m: number = 24;
  const wdt: number = 32;
  let n: number = Math.floor(w / m) + (w % m !== 0 ? 1 : 0);
  let w0: number = Math.floor(w / n);
  let y0: number = w0 < wdt ? Math.floor(rRange / 2 ** w0) * 2 ** w0 : 0;
  if (rRange - y0 > Math.floor(y0 / n)) {
    ++n;
    w0 = Math.floor(w / n);
    y0 = w0 < wdt ? Math.floor(rRange / 2 ** w0) * 2 ** w0 : 0;
  }
  const n0: number = n - (w % n);
  const y1: number =
    w0 < wdt - 1 ? Math.floor(rRange / 2 ** (w0 + 1)) * 2 ** (w0 + 1) : 0;
  const mask0: number = w0 > 0 ? 2 ** w0 - 1 : 0;
  const mask1: number = 2 ** (w0 + 1) - 1;
  let sp: number = 0;
  for (let k: number = 0; k < n0; ++k) {
    let u: number;
    do u = draw(state);
    while (u >= y0);
    sp = sp * 2 ** w0 + (u & mask0);
  }
  for (let k: number = n0; k < n; ++k) {
    let u: number;
    do u = draw(state);
    while (u >= y1);
    sp = sp * 2 ** (w0 + 1) + (u & mask1);
  }
  return sp % 2 ** 32;
}

/*
 * The engine's next word (`subtract_with_carry_engine::operator()`), its long
 * lag `r` 24 and short lag `s` 10.
 */
function draw(state: IHumanRandomSeedsState): number {
  const r: number = 24;
  const s: number = 10;
  const x: number[] = state.words;
  const xs: number = x[(state.index + (r - s)) % r]!;
  const xr: number = x[state.index]!;
  const carry: number =
    state.carry === 0 ? (xs < xr ? 1 : 0) : xs !== 0 ? (xs <= xr ? 1 : 0) : 1;
  const value: number = (((xs - xr - state.carry) % TWO24) + TWO24) % TWO24;
  x[state.index] = value;
  state.carry = carry;
  state.index = (state.index + 1) % r;
  return value;
}
