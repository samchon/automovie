import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPngHighRange } from "./IPngHighRange";
import { PQ } from "./PQ";
import { SCREEN_VIEW } from "./SCREEN_VIEW";
import { drawScreenView } from "./drawScreenView";
import { encodeSrgb } from "./encodeSrgb";
import { encodeSrgbByteWith } from "./encodeSrgbByteWith";

/** View one pixel whose channels are the given 16-bit shares. */
function view(transfer: "pq" | "hlg", primaries: "bt709" | "bt2020", values: readonly [number, number, number]): number[] {
  const data: Uint16Array = Uint16Array.from([...values.map((value: number): number => Math.round(value * 65_535)), 65_535]);
  return [...drawScreenView({ width: 1, height: 1, data }, { transfer, primaries }).pixels];
}

describe("drawScreenView", (): void => {
  test("leaves light below the knee as it is and brings the peak to white", (): void => {
    for (const light of [1, 10, 40]) {
      const value: number = PQ.encode(light);
      const byte: number = Math.round(255 * encodeSrgb(light / SCREEN_VIEW.white));
      assert.deepEqual(view("pq", "bt709", [value, value, value]), [byte, byte, byte, 255]);
    }
    for (const light of [1_000, 4_000]) {
      const value: number = PQ.encode(light);
      assert.deepEqual(view("pq", "bt709", [value, value, value]), [255, 255, 255, 255]);
    }
    assert.deepEqual(view("pq", "bt2020", [0, 0, 0]), [0, 0, 0, 255]);
  });

  test("grows with light, and keeps white white in either primaries", (): void => {
    for (const transfer of ["pq", "hlg"] as const) {
      let last: number = -1;
      for (let step: number = 0; step <= 20; ++step) {
        const value: number = (step / 20) * (transfer === "pq" ? PQ.encode(SCREEN_VIEW.peak) : 1);
        const [r, g, b] = view(transfer, "bt2020", [value, value, value]) as [number, number, number, number];
        assert.ok(r >= last && Math.abs(r - g) <= 1 && Math.abs(g - b) <= 1);
        last = r;
      }
      assert.equal(last, 255);
    }
  });

  test("shows the same light alike from PQ and HLG", (): void => {
    // An HLG value of 0.75 is the 203 cd/m2 of a white page on a display of 1,000.
    const value: number = PQ.encode(SCREEN_VIEW.white);
    assert.ok(Math.abs(view("hlg", "bt2020", [0.75, 0.75, 0.75])[0]! - view("pq", "bt2020", [value, value, value])[0]!) <= 1);
  });

  test("reuses adjacent equal RGB bytes and clamped PQ numerators with exact byte parity and bounded powers/sqrts", (): void => {
    const TO_BT709: Readonly<Record<IPngHighRange["primaries"], readonly number[]>> = {
      bt709: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      bt2020: [
        1.660491, -0.587641, -0.07285, -0.12455, 1.1329, -0.008349, -0.018151,
        -0.100579, 1.11873,
      ],
      "p3-d65": [
        1.22494, -0.22494, 0, -0.042057, 1.042057, 0, -0.019638, -0.078636,
        1.098274,
      ],
    };
    const LUMINANCE: Readonly<
      Record<IPngHighRange["primaries"], readonly [number, number, number]>
    > = {
      bt709: [0.2126, 0.7152, 0.0722],
      bt2020: [0.2627, 0.678, 0.0593],
      "p3-d65": [0.228975, 0.691739, 0.079287],
    };

    /** Independent direct BT.2390 + BT.2100 reference without RGB or clamped reuse. */
    function directScreenView(
      data: Uint8Array | Uint16Array,
      range: IPngHighRange,
    ): {
      readonly pixels: Uint8ClampedArray;
      readonly pows: number;
      readonly sqrts: number;
    } {
      let pows: number = 0;
      let sqrts: number = 0;
      const pow = (base: number, exp: number): number => {
        ++pows;
        return AutoMovieGeometryMath.pow(base, exp);
      };
      const sqrt = (x: number): number => {
        ++sqrts;
        return Math.sqrt(x);
      };
      const deep: boolean = data instanceof Uint16Array;
      const top: number = deep ? 65_535 : 255;
      const [wr, wg, wb] = LUMINANCE[range.primaries];
      const matrix: readonly number[] = TO_BT709[range.primaries];
      const scale: number = PQ.encode(SCREEN_VIEW.peak, pow);
      const target: number = PQ.encode(SCREEN_VIEW.white, pow) / scale;
      const knee: number = 1.5 * target - 0.5;
      const lightCache: Float64Array = new Float64Array(top + 1).fill(-1);
      const lightOf = (code: number): number => {
        let value: number = lightCache[code]!;
        if (value < 0) {
          const norm: number = code / top;
          value =
            range.transfer === "pq"
              ? PQ.decode(norm, pow)
              : norm <= 0.5
                ? (norm * norm) / 3
                : (AutoMovieGeometryMath.exp((norm - 0.55991073) / 0.17883277) +
                    0.28466892) /
                  12;
          lightCache[code] = value;
        }
        return value;
      };
      const shareOf = (most: number): number => {
        if (most <= 0) return 0;
        const value: number = Math.min(1, PQ.encode(most, pow) / scale);
        let rolled: number = value;
        if (value > knee) {
          const t: number = (value - knee) / (1 - knee);
          const sq: number = t * t;
          const cu: number = sq * t;
          rolled =
            (2 * cu - 3 * sq + 1) * knee +
            (cu - 2 * sq + t) * (1 - knee) +
            (3 * sq - 2 * cu) * target;
        }
        return PQ.decode(rolled * scale, pow) / (most * SCREEN_VIEW.white);
      };
      const shares: Float64Array = new Float64Array(
        range.transfer === "pq" ? top + 1 : 0,
      ).fill(-1);
      const out: Uint8ClampedArray = new Uint8ClampedArray(data.length);
      for (let at: number = 0; at < data.length; at += 4) {
        let r: number = lightOf(data[at]!);
        let g: number = lightOf(data[at + 1]!);
        let b: number = lightOf(data[at + 2]!);
        if (range.transfer === "hlg") {
          const gain: number =
            SCREEN_VIEW.peak * pow(wr * r + wg * g + wb * b, 0.2);
          r *= gain;
          g *= gain;
          b *= gain;
        }
        let share: number;
        if (range.transfer === "hlg") share = shareOf(Math.max(r, g, b));
        else {
          const most: number = Math.max(data[at]!, data[at + 1]!, data[at + 2]!);
          if (shares[most]! < 0) shares[most] = shareOf(lightOf(most));
          share = shares[most]!;
        }
        r *= share;
        g *= share;
        b *= share;
        for (let ch: number = 0; ch < 3; ++ch) {
          out[at + ch] = encodeSrgbByteWith(
            Math.min(
              1,
              Math.max(
                0,
                matrix[ch * 3]! * r +
                  matrix[ch * 3 + 1]! * g +
                  matrix[ch * 3 + 2]! * b,
              ),
            ),
            sqrt,
          );
        }
        out[at + 3] = deep ? data[at + 3]! >> 8 : data[at + 3]!;
      }
      return { pixels: out, pows, sqrts };
    }

    function measure(
      data: Uint8Array | Uint16Array,
      width: number,
      range: IPngHighRange,
    ): {
      readonly pixels: Uint8ClampedArray;
      readonly pows: number;
      readonly sqrts: number;
    } {
      let pows: number = 0;
      let sqrts: number = 0;
      const result = drawScreenView(
        { width, height: 1, data },
        range,
        {
          pow: (base: number, exp: number): number => {
            ++pows;
            return AutoMovieGeometryMath.pow(base, exp);
          },
          sqrt: (x: number): number => {
            ++sqrts;
            return Math.sqrt(x);
          },
        },
      );
      return { pixels: result.pixels, pows, sqrts };
    }

    for (const count of [16, 32]) {
      // 1. N identical positive interior HLG pixels with varying 16-bit alpha:
      //    9 powers vs 4 + 5N, and 3 sRGB square roots vs 3N.
      const identicalHlg: Uint16Array = new Uint16Array(count * 4);
      for (let i: number = 0; i < count; ++i) {
        identicalHlg[i * 4] = 44_000;
        identicalHlg[i * 4 + 1] = 36_000;
        identicalHlg[i * 4 + 2] = 28_000;
        // Exercise low-byte rounding and full high-byte range (0x00ff -> 0, 0x0100 -> 1, ...).
        identicalHlg[i * 4 + 3] =
          i === 0 ? 0x00ff : i === 1 ? 0x0100 : ((i * 2048 + 0x7f) & 0xffff);
      }
      const hlgRange: IPngHighRange = { transfer: "hlg", primaries: "bt2020" };
      const gotIdentical = measure(identicalHlg, count, hlgRange);
      const refIdentical = directScreenView(identicalHlg, hlgRange);
      assert.deepEqual(gotIdentical.pixels, refIdentical.pixels);
      assert.equal(gotIdentical.pows, 9);
      assert.equal(refIdentical.pows, 4 + 5 * count);
      assert.equal(gotIdentical.sqrts, 3);
      assert.equal(refIdentical.sqrts, 3 * count);
      assert.equal(gotIdentical.pixels[3], 0);
      assert.equal(gotIdentical.pixels[7], 1);

      // 2. Alternating-blue negative control with fixed red maximum:
      //    forces 3 channel comparisons and all misses (4 + 5N powers, 3N sqrts),
      //    reading each raw channel once in order.
      const alternatingBlue: Uint16Array = new Uint16Array(count * 4);
      for (let i: number = 0; i < count; ++i) {
        alternatingBlue[i * 4] = 56_000;
        alternatingBlue[i * 4 + 1] = 22_000;
        alternatingBlue[i * 4 + 2] = i % 2 === 0 ? 12_000 : 18_000;
        alternatingBlue[i * 4 + 3] = 65_535;
      }
      const readOrder: number[] = [];
      const proxiedAlt: Uint16Array = new Proxy(alternatingBlue, {
        get: (target: Uint16Array, key: string | symbol): unknown => {
          if (typeof key === "string" && /^\d+$/u.test(key))
            readOrder.push(Number(key));
          return Reflect.get(target, key, target);
        },
      });
      const gotAlt = measure(proxiedAlt, count, hlgRange);
      const refAlt = directScreenView(alternatingBlue, hlgRange);
      assert.deepEqual(gotAlt.pixels, refAlt.pixels);
      assert.equal(gotAlt.pows, 4 + 5 * count);
      assert.equal(gotAlt.sqrts, 3 * count);
      assert.equal(readOrder.length, count * 4);
      assert.deepEqual(readOrder.slice(0, 8), [0, 1, 2, 3, 4, 5, 6, 7]);

      // 3. Distinct capped chromatic PQ inputs (all > peak 1000 cd/m2, zero RGB hits):
      //    reuses the clamped decoded numerator once (6 + 4N powers vs 4 + 6N) while
      //    preserving the exact original denominator on non-peak channels.
      const cappedPq: Uint16Array = new Uint16Array(count * 4);
      const midCode: number = Math.round(PQ.encode(120) * 65_535);
      const lowCode: number = Math.round(PQ.encode(45) * 65_535);
      for (let i: number = 0; i < count; ++i) {
        cappedPq[i * 4] = Math.round(PQ.encode(1_200 + i * 200) * 65_535);
        cappedPq[i * 4 + 1] = midCode;
        cappedPq[i * 4 + 2] = lowCode;
        cappedPq[i * 4 + 3] = 65_535;
      }
      const pqRange: IPngHighRange = { transfer: "pq", primaries: "p3-d65" };
      const gotCapped = measure(cappedPq, count, pqRange);
      const refCapped = directScreenView(cappedPq, pqRange);
      assert.deepEqual(gotCapped.pixels, refCapped.pixels);
      assert.equal(gotCapped.pows, 6 + 4 * count + 4);
      assert.equal(refCapped.pows, 4 + 6 * count + 4);
    }

    // 4. 8-bit direct alpha, black, knee, peak and all three primaries match direct evaluation.
    const eightBit: Uint8Array = Uint8Array.from([
      0, 0, 0, 17,
      0, 0, 0, 200,
      191, 191, 191, 99,
      255, 255, 255, 250,
    ]);
    for (const primaries of ["bt709", "bt2020", "p3-d65"] as const) {
      for (const transfer of ["hlg", "pq"] as const) {
        const range: IPngHighRange = { transfer, primaries };
        const got = measure(eightBit, 4, range);
        const ref = directScreenView(eightBit, range);
        assert.deepEqual(got.pixels, ref.pixels);
      }
    }
  });
});
