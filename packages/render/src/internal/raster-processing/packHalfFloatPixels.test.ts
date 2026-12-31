import assert from "node:assert/strict";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";
import { describe, test } from "vitest";

import { PQ } from "./PQ";
import { SCREEN_VIEW } from "./SCREEN_VIEW";
import { decodePng } from "./decodePng";
import { encodeDeepPng } from "./encodeDeepPng";
import { encodeDeepTransfer } from "./encodeDeepTransfer";
import { evaluateHlgOetfHermite } from "./evaluateHlgOetfHermite";
import { evaluateNegSixthHermite } from "./evaluateNegSixthHermite";
import { hashRasterImage } from "./hashRasterImage";
import { packHalfFloatPixels } from "./packHalfFloatPixels";
import { packSrgbBytesToDeep } from "./packSrgbBytesToDeep";
import { quantizeHlgChannels } from "./quantizeHlgChannels";
import { readPngHighRange } from "./readPngHighRange";

function halvesOf(values: readonly number[]): Uint16Array {
  return Uint16Array.from(values, (value: number): number =>
    THREE.DataUtils.toHalfFloat(value),
  );
}

function readU16LE(bytes: Uint8Array, index: number): number {
  return bytes[2 * index]! | (bytes[2 * index + 1]! << 8);
}

function exactHlgOetf(signal: number): number {
  if (signal <= 0) return 0;
  if (signal <= 1 / 12) return Math.sqrt(3 * signal);
  return 0.17883277 * AutoMovieGeometryMath.log(12 * signal - 0.28466892) +
    0.55991073;
}

function exactHlgCodes(
  r: number,
  g: number,
  b: number,
): readonly [number, number, number] {
  const dr: number = Math.max(0, (r * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
  const dg: number = Math.max(0, (g * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
  const db: number = Math.max(0, (b * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
  const yd: number = 0.2126 * dr + 0.7152 * dg + 0.0722 * db;
  const gain: number = yd > 0 ? AutoMovieGeometryMath.pow(yd, -1 / 6) : 0;
  const q = (d: number): number =>
    Math.min(
      65_535,
      Math.max(0, Math.round(exactHlgOetf(Math.min(1, d * gain)) * 65_535)),
    );
  return [q(dr), q(dg), q(db)];
}

function trackLutWrites(table: Int32Array): {
  readonly proxy: Int32Array;
  readonly writes: () => number;
} {
  let count: number = 0;
  const proxy: Int32Array = new Proxy(table, {
    get: (target, prop) => Reflect.get(target, prop, target),
    set(target, prop, value): boolean {
      if (typeof prop === "string" && /^\d+$/u.test(prop)) ++count;
      return Reflect.set(target, prop, value);
    },
  });
  return { proxy, writes: (): number => count };
}

describe("packHalfFloatPixels and encodeDeepPng", (): void => {
  test("preserves light above white in 16-bit PQ and distinguishes finer steps than 8 bits", (): void => {
    // 2x1 pixels: diffuse white (1.0 = 203 cd/m2) and bright specular (5.0 = 1015 cd/m2).
    const input: Uint16Array = halvesOf([1, 1, 1, 1, 5, 5, 5, 1]);
    const packed: Uint8Array = packHalfFloatPixels(input, 2, 1, 1, "pq", false);
    assert.equal(packed.length, 2 * 1 * 8);
    const whiteCode: number = readU16LE(packed, 0);
    const highlightCode: number = readU16LE(packed, 4);
    const expectedWhite: number = Math.round(PQ.encode(SCREEN_VIEW.white) * 65_535);
    const expectedHighlight: number = Math.round(
      PQ.encode(5 * SCREEN_VIEW.white) * 65_535,
    );
    assert.ok(Math.abs(whiteCode - expectedWhite) <= 1, `${whiteCode} vs ${expectedWhite}`);
    assert.ok(
      Math.abs(highlightCode - expectedHighlight) <= 2,
      `${highlightCode} vs ${expectedHighlight}`,
    );
    assert.ok(highlightCode > whiteCode, "highlight above white must exceed diffuse white");

    // Two nearby linear values that would collapse in 8-bit stay distinct in 16-bit.
    const fine: Uint8Array = packHalfFloatPixels(
      halvesOf([0.5, 0.5, 0.5, 1, 0.502, 0.502, 0.502, 1]),
      2,
      1,
      1,
      "pq",
      false,
    );
    assert.notEqual(readU16LE(fine, 0), readU16LE(fine, 4));
  });

  test("quantizes each value of a picture once, with the code of its formula, for both flipY orientations and sRGB fallback", (): void => {
    const pixel: readonly number[] = [0.25, 1, 5, 0.5];
    const codes: Int32Array = new Int32Array(65_536).fill(-1);
    const tracked = trackLutWrites(codes);
    const input: Uint16Array = halvesOf([...pixel, ...pixel, ...pixel]);
    const pack = (flipY: boolean): Uint8Array =>
      packHalfFloatPixels(
        input,
        3,
        1,
        1,
        "pq",
        flipY,
        undefined,
        false,
        tracked.proxy,
      );
    const packed: Uint8Array = pack(false);
    assert.equal(tracked.writes(), 3);
    // A second picture (and a flipY=true pass) of the same light writes zero new codes.
    assert.deepEqual(pack(false), packed);
    assert.deepEqual(pack(true), packed);
    assert.equal(tracked.writes(), 3);
    const code = (light: number): number =>
      Math.round(PQ.encode(light * SCREEN_VIEW.white) * 65_535);
    const expected: readonly number[] = [code(0.25), code(1), code(5), 32_768];
    for (let at: number = 0; at < 12; ++at)
      assert.equal(readU16LE(packed, at), expected[at % 4], `${at}`);

    // Positive control: introducing a new half-float value writes exactly 1 more entry.
    packHalfFloatPixels(
      halvesOf([2, 1, 5, 0.5]),
      1,
      1,
      1,
      "pq",
      true,
      undefined,
      false,
      tracked.proxy,
    );
    assert.equal(tracked.writes(), 4);

    // Lazy sRGB->PQ byte LUT populates only encountered byte values (1 for uniform input).
    const srgbCodes: Int32Array = new Int32Array(256).fill(-1);
    const trackedSrgb = trackLutWrites(srgbCodes);
    const uniform: Uint8Array = new Uint8Array(4 * 1_000).fill(200);
    const firstSrgb: Uint8Array = packSrgbBytesToDeep(
      uniform,
      "pq",
      undefined,
      trackedSrgb.proxy,
    );
    assert.equal(trackedSrgb.writes(), 1);
    const secondSrgb: Uint8Array = packSrgbBytesToDeep(
      uniform,
      "pq",
      undefined,
      trackedSrgb.proxy,
    );
    assert.deepEqual(secondSrgb, firstSrgb);
    assert.equal(trackedSrgb.writes(), 1);
  });

  test("evaluates HLG Hermite within proved 4e-9 error bound and achieves exact 16-bit parity on neutral and chromatic light", (): void => {
    // 1. Verify evaluateNegSixthHermite relative error <= 3.75e-9 across all 63 binary exponents [-31, 31].
    let worstNegSixthRel: number = 0;
    for (let exp: number = -31; exp <= 31; ++exp) {
      const base: number = AutoMovieGeometryMath.pow(2, exp);
      for (let step: number = 0; step <= 64; ++step) {
        const yd: number = base * (1 + step / 65);
        const exact: number = AutoMovieGeometryMath.pow(yd, -1 / 6);
        const approx: number = evaluateNegSixthHermite(yd);
        const rel: number = Math.abs(approx - exact) / exact;
        if (rel > worstNegSixthRel) worstNegSixthRel = rel;
      }
    }
    assert.ok(
      worstNegSixthRel <= 3.75e-9,
      `negSixth relative error ${worstNegSixthRel} exceeded 3.75e-9`,
    );

    // 2. Verify evaluateHlgOetfHermite absolute error <= 2.7e-9 across [0, 1] including 1/12 seam.
    let worstOetfAbs: number = 0;
    for (let i: number = 0; i <= 4_096; ++i) {
      const signal: number = i / 4_096;
      const exact: number = exactHlgOetf(signal);
      const approx: number = evaluateHlgOetfHermite(signal);
      const err: number = Math.abs(approx - exact);
      if (err > worstOetfAbs) worstOetfAbs = err;
    }
    assert.ok(
      worstOetfAbs <= 2.7e-9,
      `HLG OETF error ${worstOetfAbs} exceeded 2.7e-9`,
    );

    // 3. Verify 0-LSB exact 16-bit code parity on neutral, chromatic, extreme, and near-tie inputs.
    const out: Uint8Array = new Uint8Array(8);
    const samples: readonly (readonly [number, number, number])[] = [
      [0, 0, 0],
      [-0.5, 0, 0],
      [0.001, 0.001, 0.001],
      [0.18, 0.18, 0.18],
      [1, 1, 1],
      [
        SCREEN_VIEW.peak / SCREEN_VIEW.white,
        SCREEN_VIEW.peak / SCREEN_VIEW.white,
        SCREEN_VIEW.peak / SCREEN_VIEW.white,
      ],
      [10, 10, 10],
      [0.01, 0.5, 4.2],
      [3.7, 0.02, 0.9],
      [0.0833333, 0.0833334, 0.0833335],
      [1e-12, 2e-12, 5e-12],
      [1e12, 5e11, 2e11],
    ];
    for (const [r, g, b] of samples) {
      encodeDeepTransfer(r, g, b, 1, "hlg", out, 0);
      assert.deepEqual(
        [readU16LE(out, 0), readU16LE(out, 1), readU16LE(out, 2)],
        exactHlgCodes(r, g, b),
        `(${r}, ${g}, ${b})`,
      );
    }

    // 4. Deterministic work-count + positive-control guard for neutral HLG half-float LUT.
    const neutralLut: Int32Array = new Int32Array(65_536).fill(-1);
    const trackedNeutral = trackLutWrites(neutralLut);
    const neutralFrame: Uint16Array = halvesOf([
      0.18, 0.18, 0.18, 1,
      0.18, 0.18, 0.18, 1,
      1.0, 1.0, 1.0, 1,
      2.5, 0.5, 0.1, 1,
    ]);
    const hlgPacked: Uint8Array = packHalfFloatPixels(
      neutralFrame,
      4,
      1,
      1,
      "hlg",
      false,
      undefined,
      false,
      trackedNeutral.proxy,
    );
    // Exactly 2 distinct neutral half-floats (0.18 and 1.0) populate the LUT; chromatic pixel writes 0.
    assert.equal(trackedNeutral.writes(), 2);
    // Repeat frame (and flipY=true) writes 0 new entries and matches bit-for-bit.
    assert.deepEqual(
      packHalfFloatPixels(
        neutralFrame,
        4,
        1,
        1,
        "hlg",
        false,
        undefined,
        false,
        trackedNeutral.proxy,
      ),
      hlgPacked,
    );
    assert.deepEqual(
      packHalfFloatPixels(
        neutralFrame,
        4,
        1,
        1,
        "hlg",
        true,
        undefined,
        false,
        trackedNeutral.proxy,
      ),
      hlgPacked,
    );
    assert.equal(trackedNeutral.writes(), 2);
    // Positive control: every pixel matches exact BT.2100-2 formula bit-for-bit.
    for (let i: number = 0; i < 4; ++i) {
      const r: number = THREE.DataUtils.fromHalfFloat(neutralFrame[i * 4]!);
      const g: number = THREE.DataUtils.fromHalfFloat(neutralFrame[i * 4 + 1]!);
      const b: number = THREE.DataUtils.fromHalfFloat(neutralFrame[i * 4 + 2]!);
      assert.deepEqual(
        [
          readU16LE(hlgPacked, i * 4),
          readU16LE(hlgPacked, i * 4 + 1),
          readU16LE(hlgPacked, i * 4 + 2),
        ],
        exactHlgCodes(r, g, b),
        `pixel ${i}`,
      );
    }

    // 5. Share exact HLG fallback gain across tied chromatic channels (#8723).
    const invHlgOetf = (v: number): number =>
      v <= 0.5
        ? (v * v) / 3
        : (Math.exp((v - 0.55991073) / 0.17883277) + 0.28466892) / 12;
    const makeTiedRgb = (
      codeR: number,
      codeG: number,
      codeB: number,
    ): readonly [number, number, number] => {
      const sr: number = invHlgOetf(codeR / 65_535);
      const sg: number = invHlgOetf(codeG / 65_535);
      const sb: number = invHlgOetf(codeB / 65_535);
      let yd: number = 0.25;
      for (let it: number = 0; it < 32; ++it) {
        const gInv: number = AutoMovieGeometryMath.pow(yd, 1 / 6);
        yd = 0.2126 * (sr * gInv) + 0.7152 * (sg * gInv) + 0.0722 * (sb * gInv);
      }
      const scale: number =
        (AutoMovieGeometryMath.pow(yd, 1 / 6) * SCREEN_VIEW.peak) / SCREEN_VIEW.white;
      return [sr * scale, sg * scale, sb * scale];
    };

    const tiedSamples: readonly (readonly [number, number, number])[] = [
      // All 3 channels tied: red below 1/12 join, green near 1/12 join, blue above join (both neighbors).
      makeTiedRgb(18_000.4998, 32_767.5002, 50_000.4997),
      makeTiedRgb(18_000.5002, 32_767.4998, 50_000.5003),
      // 2 channels tied + 1 clipped above 1 (solve fixed point with fixed clipped b = 12).
      (() => {
        const sr: number = invHlgOetf(20_000.5001 / 65_535);
        const sg: number = invHlgOetf(45_000.4999 / 65_535);
        const dbFixed: number = (12 * SCREEN_VIEW.white) / SCREEN_VIEW.peak;
        let yd: number = 0.25;
        for (let it: number = 0; it < 32; ++it) {
          const gInv: number = AutoMovieGeometryMath.pow(yd, 1 / 6);
          yd = 0.2126 * (sr * gInv) + 0.7152 * (sg * gInv) + 0.0722 * dbFixed;
        }
        const scale: number =
          (AutoMovieGeometryMath.pow(yd, 1 / 6) * SCREEN_VIEW.peak) / SCREEN_VIEW.white;
        return [sr * scale, sg * scale, 12] as const;
      })(),
    ];
    for (const [r, g, b] of tiedSamples) {
      const dr: number = Math.max(0, (r * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
      const dg: number = Math.max(0, (g * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
      const db: number = Math.max(0, (b * SCREEN_VIEW.white) / SCREEN_VIEW.peak);
      const yd: number = 0.2126 * dr + 0.7152 * dg + 0.0722 * db;
      let powCalls: number = 0;
      let logCalls: number = 0;
      const countedMath = {
        pow(base: number, exp: number): number {
          ++powCalls;
          return AutoMovieGeometryMath.pow(base, exp);
        },
        log(x: number): number {
          ++logCalls;
          return AutoMovieGeometryMath.log(x);
        },
      };
      const codes = quantizeHlgChannels(dr, dg, db, yd, false, countedMath);
      assert.equal(powCalls, 1, `expected shared 1 pow call, got ${powCalls}`);
      assert.ok(logCalls >= 1 && logCalls <= 3, `logCalls=${logCalls}`);
      assert.deepEqual(codes, exactHlgCodes(r, g, b));
      encodeDeepTransfer(r, g, b, 1, "hlg", out, 0);
      assert.deepEqual([readU16LE(out, 0), readU16LE(out, 1), readU16LE(out, 2)], codes);
    }

    // Interior chromatic pixel with no half-integer ties executes 0 pow and 0 log calls.
    {
      const [r, g, b] = makeTiedRgb(18_000.2, 35_000.8, 52_000.1);
      const dr: number = (r * SCREEN_VIEW.white) / SCREEN_VIEW.peak;
      const dg: number = (g * SCREEN_VIEW.white) / SCREEN_VIEW.peak;
      const db: number = (b * SCREEN_VIEW.white) / SCREEN_VIEW.peak;
      const yd: number = 0.2126 * dr + 0.7152 * dg + 0.0722 * db;
      let powCalls: number = 0;
      let logCalls: number = 0;
      const codes = quantizeHlgChannels(dr, dg, db, yd, false, {
        pow: (base, exp) => {
          ++powCalls;
          return AutoMovieGeometryMath.pow(base, exp);
        },
        log: (x) => {
          ++logCalls;
          return AutoMovieGeometryMath.log(x);
        },
      });
      assert.deepEqual([powCalls, logCalls], [0, 0]);
      assert.deepEqual(codes, exactHlgCodes(r, g, b));
    }

    // N=8 and 2N=16 all-3-tied pixels: shared path uses N pow calls vs 3N on unshared per-channel path.
    for (const count of [8, 16]) {
      const pixels: (readonly [number, number, number])[] = Array.from({ length: count }, (_, i) =>
        makeTiedRgb(15_000.5001 + i * 100, 36_000.4999 + i * 100, 52_000.5002 + i * 100),
      );
      let sharedPow: number = 0;
      let sharedLog: number = 0;
      let unsharedPow: number = 0;
      for (const [r, g, b] of pixels) {
        const dr: number = (r * SCREEN_VIEW.white) / SCREEN_VIEW.peak;
        const dg: number = (g * SCREEN_VIEW.white) / SCREEN_VIEW.peak;
        const db: number = (b * SCREEN_VIEW.white) / SCREEN_VIEW.peak;
        const yd: number = 0.2126 * dr + 0.7152 * dg + 0.0722 * db;
        const codes = quantizeHlgChannels(dr, dg, db, yd, false, {
          pow: (base, exp) => {
            ++sharedPow;
            return AutoMovieGeometryMath.pow(base, exp);
          },
          log: (x) => {
            ++sharedLog;
            return AutoMovieGeometryMath.log(x);
          },
        });
        assert.deepEqual(codes, exactHlgCodes(r, g, b));
        // Real separate-channel control: quantize each channel independently with its own gain fallback.
        const unsharedMath = {
          pow: (base: number, exp: number): number => {
            ++unsharedPow;
            return AutoMovieGeometryMath.pow(base, exp);
          },
          log: (x: number): number => AutoMovieGeometryMath.log(x),
        };
        const [ur] = quantizeHlgChannels(dr, dr, dr, yd, true, unsharedMath);
        const [ug] = quantizeHlgChannels(dg, dg, dg, yd, true, unsharedMath);
        const [ub] = quantizeHlgChannels(db, db, db, yd, true, unsharedMath);
        assert.deepEqual([ur, ug, ub], codes);
      }
      assert.equal(sharedPow, count, `N=${count} sharedPow=${sharedPow}`);
      assert.equal(sharedLog, 2 * count, `N=${count} sharedLog=${sharedLog}`);
      assert.equal(unsharedPow, 3 * count, `N=${count} unsharedPow=${unsharedPow}`);
    }
  });

  test("preserves light above white in 16-bit HLG with BT.2408 reference white at 75 percent", (): void => {
    const peakRatio: number = SCREEN_VIEW.peak / SCREEN_VIEW.white;
    const input: Uint16Array = halvesOf([1, 1, 1, 1, peakRatio, peakRatio, peakRatio, 1]);
    const packed: Uint8Array = packHalfFloatPixels(input, 2, 1, 1, "hlg", false);
    const whiteCode: number = readU16LE(packed, 0);
    const peakCode: number = readU16LE(packed, 4);
    assert.ok(Math.abs(whiteCode / 65_535 - 0.75) < 0.002, `${whiteCode / 65_535}`);
    assert.ok(peakCode >= 65_500, `${peakCode}`);
    assert.ok(peakCode > whiteCode);
  });

  test("averages 2x2 half-float blocks, flips top-down and writes 16-bit PNGs with cICP", async (): Promise<void> => {
    // 2x2 block: bottom row (y=0) is 0.0, top row (y=1) is 2.0 -> mean 1.0.
    const input: Uint16Array = halvesOf([
      0, 0, 0, 1, 0, 0, 0, 1,
      2, 2, 2, 1, 2, 2, 2, 1,
    ]);
    const packed: Uint8Array = packHalfFloatPixels(input, 2, 2, 2, "pq", true);
    assert.equal(packed.length, 8);
    const meanCode: number = readU16LE(packed, 0);
    const expectedWhite: number = Math.round(PQ.encode(SCREEN_VIEW.white) * 65_535);
    assert.ok(Math.abs(meanCode - expectedWhite) <= 1, `${meanCode} vs ${expectedWhite}`);

    const raster = {
      width: 1,
      height: 1,
      pixels: new Uint8ClampedArray(packed.buffer, packed.byteOffset, packed.byteLength),
    };
    assert.match(hashRasterImage(raster), /^sha256:[0-9a-f]{64}$/u);
    const pngBytes: Uint8Array = await encodeDeepPng(raster, "pq");
    assert.deepEqual(readPngHighRange(pngBytes), { transfer: "pq", primaries: "bt709" });
    const decoded = await decodePng(pngBytes, { checksums: true, transparency: false });
    assert.ok(decoded.data instanceof Uint16Array);
    assert.equal(decoded.data[0], meanCode);

    // Transparent 16-bit RGBA PNG keeps alpha (colour type 6).
    const rgbaPng: Uint8Array = await encodeDeepPng(raster, "pq", { alpha: true });
    const decodedAlpha = await decodePng(rgbaPng, { checksums: true, transparency: true });
    assert.ok(decodedAlpha.data instanceof Uint16Array);
    assert.equal(decodedAlpha.data[0], meanCode);
    assert.equal(decodedAlpha.data[3], 65_535);
  });

  test("converts 8-bit sRGB composited/filler bytes into matching PQ/HLG transfer codes instead of raw widening", (): void => {
    // sRGB diffuse white (255, 255, 255, 128) must map to 203 cd/m2 in PQ and 75% in HLG, never peak 65535.
    const white8: Uint8Array = Uint8Array.from([255, 255, 255, 128]);
    const pqBytes: Uint8Array = packSrgbBytesToDeep(white8, "pq");
    const expectedPqWhite: number = Math.round(PQ.encode(SCREEN_VIEW.white) * 65_535);
    assert.equal(readU16LE(pqBytes, 0), expectedPqWhite);
    assert.equal(readU16LE(pqBytes, 3), Math.round((128 / 255) * 65_535));

    const hlgBytes: Uint8Array = packSrgbBytesToDeep(white8, "hlg");
    assert.ok(Math.abs(readU16LE(hlgBytes, 0) / 65_535 - 0.75) < 0.002);

    const srgbBytes: Uint8Array = packSrgbBytesToDeep(white8, "srgb");
    assert.equal(readU16LE(srgbBytes, 0), 65_535);
    assert.equal(readU16LE(srgbBytes, 3), 128 * 257);

    // Premultiplied sRGB half-float input unpremultiplies cleanly to straight alpha.
    const premul: Uint8Array = packHalfFloatPixels(
      halvesOf([0.25, 0.5, 0.0, 0.5]),
      1,
      1,
      1,
      "srgb",
      false,
      undefined,
      true,
    );
    assert.ok(Math.abs(readU16LE(premul, 0) / 65_535 - 0.5) < 0.002);
    assert.equal(readU16LE(premul, 1), 65_535);
    assert.ok(Math.abs(readU16LE(premul, 3) / 65_535 - 0.5) < 0.002);
  });

  test("matches CPU factor-2 flipY packing bit-for-bit on GPU-downsampled factor-1 top-down inputs", (): void => {
    // 2x2 bottom-up block: bottom row (y=0) is [0.25, 0.5, 1.0, 1.0], top row (y=1) is [1.75, 3.5, 5.0, 1.0].
    // Exact mean is [1.0, 2.0, 3.0, 1.0].
    const superSampled: Uint16Array = halvesOf([
      0.25, 0.5, 1.0, 1.0, 0.25, 0.5, 1.0, 1.0,
      1.75, 3.5, 5.0, 1.0, 1.75, 3.5, 5.0, 1.0,
    ]);
    const gpuDownsampled: Uint16Array = halvesOf([1.0, 2.0, 3.0, 1.0]);
    for (const encoding of ["pq", "hlg", "srgb"] as const) {
      const cpuPacked: Uint8Array = packHalfFloatPixels(
        superSampled,
        2,
        2,
        2,
        encoding,
        true,
      );
      const fastPacked: Uint8Array = packHalfFloatPixels(
        gpuDownsampled,
        1,
        1,
        1,
        encoding,
        false,
      );
      assert.deepEqual(fastPacked, cpuPacked, encoding);
    }
  });
});
