import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IWayCondition } from "./IWayCondition";
import { evaluateBeamKernel } from "./evaluateBeamKernel";
import { readDeparture } from "./readDeparture";
import { solveLeastCurve } from "./solveLeastCurve";
import { writeDepartures } from "./writeDepartures";

describe("The least departure under conditions", (): void => {
  /** Integral of the squared second derivative, exact for cubic pieces. */
  const bend = ({ times, coefficients }: IAutoMovieStagedCurve): number =>
    [...times].slice(1).reduce((sum, until, piece) => {
      const span: number = until - (times[piece] ?? 0);
      const [, , half = 0, sixth = 0] = coefficients.subarray(4 * piece, 4 * piece + 4);
      return sum + span * (4 * half ** 2 + 12 * half * sixth * span + 12 * (sixth * span) ** 2);
    }, 0);
  const second = { start: 0, end: 1 };

  test("one value at the middle bends a beam that is held at both ends", (): void => {
    const curve = solveLeastCurve([{ share: 0.5, slope: Float64Array.of(1), least: 0.3 }], Float64Array.of(1));
    assert.ok(curve);
    for (const share of [0, 0.1, 0.25, 0.5]) {
      const [value = NaN] = readDeparture(curve, share);
      assert.ok(Math.abs(value - 4 * share ** 2 * (3 - 4 * share) * 0.3) < 1e-14);
    }
    assert.ok(Math.abs(curve.measure - 192 * 0.09) < 1e-12);
    const [written] = writeDepartures(curve, second);
    assert.ok(written && Math.abs(bend(written) - 192 * 0.09) < 1e-12);
  });

  test("the written pieces are the curve, with value and rate 0 at both ends", (): void => {
    const conditions: readonly IWayCondition[] = [[0.2, 1, 0.1], [0.55, -1, 0.2], [0.9, 1, 0.05]].map(([share = 0, side = 0, least = 0]) => ({ share, slope: Float64Array.of(side, 0.5), least }));
    const curve = solveLeastCurve(conditions, Float64Array.of(1, 2));
    assert.ok(curve);
    const written = writeDepartures(curve, { start: 5, end: 7 });
    for (const [freedom, { times, coefficients }] of written.entries())
      for (let piece = 0; piece + 1 < times.length; ++piece) {
        const [k0 = 0, k1 = 0, k2 = 0, k3 = 0] = coefficients.subarray(4 * piece, 4 * piece + 4);
        const from: number = times[piece] ?? 0, until: number = times[piece + 1] ?? 0;
        for (const part of [0, 0.4, 1]) {
          const u: number = part * (until - from);
          assert.ok(Math.abs(k0 + u * (k1 + u * (k2 + u * k3)) - (readDeparture(curve, (from + u - 5) / 2)[freedom] ?? NaN)) < 1e-14);
        }
        if (piece === 0) assert.ok(k0 === 0 && k1 === 0);
        if (piece + 2 === times.length) {
          const u: number = until - from;
          assert.ok(Math.abs(k0 + u * (k1 + u * (k2 + u * k3))) < 1e-14 && Math.abs(k1 + u * (2 * k2 + 3 * u * k3)) < 1e-13);
        }
      }
  });

  test("no other choice of the conditions that hold is cheaper", (): void => {
    let state: number = 7;
    const random = (from: number, to: number): number => {
      state = (state * 48271) % 2147483647;
      return from + ((to - from) * state) / 2147483647;
    };
    const ease: Float64Array = Float64Array.of(1, 0.5, 3);
    let bound: number = 0;
    for (let round: number = 0; round < 200; ++round) {
      const conditions: readonly IWayCondition[] = Array.from({ length: 5 }, () => ({
        share: random(0.05, 0.95), slope: Float64Array.of(random(-1, 1), random(-1, 1), random(-1, 1)), least: random(-0.2, 0.4),
      }));
      const gram: readonly (readonly number[])[] = conditions.map((a) => conditions.map((b) =>
        a.slope.reduce((sum, value, k) => sum + value * (b.slope[k] ?? 0) * (ease[k] ?? 0), 0) * evaluateBeamKernel(a.share, b.share)));
      // Every set of conditions that could hold as an equality, tried one after another.
      let least: number = Infinity;
      for (let set: number = 0; set < 32; ++set) {
        const held: readonly number[] = conditions.map((_, index) => index).filter((index) => set & (1 << index));
        const forces: readonly number[] | null = held.length === 0 ? [] : AutoMovieGeometryDenseLinearAlgebraOperations.solveDenseSystem(
          held.map((i) => held.map((j) => gram[i]?.[j] ?? 0)), held.map((i) => conditions[i]?.least ?? 0));
        if (forces === null) continue;
        const met: boolean = conditions.every(({ least: asked }, i) => held.reduce((sum, j, k) => sum + (forces[k] ?? 0) * (gram[i]?.[j] ?? 0), 0) >= asked - 1e-9);
        if (met) least = Math.min(least, held.reduce((sum, i, k) => sum + (forces[k] ?? 0) * (conditions[i]?.least ?? 0), 0));
      }
      const curve = solveLeastCurve(conditions, ease);
      if (curve === null) {
        assert.equal(least, Infinity);
        continue;
      }
      assert.ok(Math.abs(curve.measure - least) <= 1e-6 * (1 + least));
      for (const { share, slope, least: asked } of conditions)
        assert.ok(readDeparture(curve, share).reduce((sum, value, k) => sum + value * (slope[k] ?? 0), 0) >= asked - 1e-6);
      const costs: number = writeDepartures(curve, second).reduce((sum, written, k) => sum + bend(written) / (ease[k] ?? 1), 0);
      assert.ok(Math.abs(costs - curve.measure) <= 1e-6 * (1 + least));
      bound += 1;
    }
    assert.ok(bound > 150);
  });

  test("conditions that stand against each other have no curve", (): void => {
    const against = [{ share: 0.5, slope: Float64Array.of(1), least: 0.3 }, { share: 0.5, slope: Float64Array.of(-1), least: -0.1 }];
    assert.equal(solveLeastCurve(against, Float64Array.of(1)), null);
    assert.equal(solveLeastCurve([{ share: 0.5, slope: Float64Array.of(0), least: 0.3 }], Float64Array.of(1)), null);
    assert.equal(solveLeastCurve([], Float64Array.of(1))?.measure, 0);
  });
});
