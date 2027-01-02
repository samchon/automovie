import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IForceFit } from "./IForceFit";
import { findImmersion } from "./findImmersion";
import { findPassing } from "./findPassing";
import { fitForces } from "./fitForces";

/** A force along one axis with the number of its readings. */
const counted = (force: (second: number) => number): { read: (second: number, out: Float64Array) => void; reads: number } => {
  const own = {
    reads: 0,
    read: (second: number, out: Float64Array): void => {
      ++own.reads;
      out[0] = force(second);
      out[1] = 0;
      out[2] = 0;
    },
  };
  return own;
};

/** The first number of a fit at a second, from the piece that begins there at the latest. */
const valueAt = ({ times, coefficients }: IForceFit, second: number): number => {
  let piece: number = 0;
  while (piece + 1 < coefficients.length && second >= times[piece + 1]!) ++piece;
  return AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients[piece]!, 0, second - times[piece]!);
};

describe("fitForces", (): void => {
  test("a certified constant takes four force readings and the checking path takes seven", () => {
    for (const certified of [true, false, true]) {
      const times: number[] = [];
      const force = counted((second) => {
        times.push(second);
        return 2;
      });
      const fit = fitForces(force.read, 3, [0, 6], null, [1e-6],
        certified ? () => ({ smooth: 0, rough: 0 }) : null);
      assert.deepEqual(times.sort((a, b) => a - b), certified
        ? [0, 2, 4, 6 - 4 * Number.EPSILON]
        : [0, 1, 2, 3, 4, 5, 6 - 4 * Number.EPSILON]);
      assert.deepEqual(fit.times, [0, 6]);
      for (const second of [0, 0.5, 2.5, 5.5]) assert.equal(valueAt(fit, second), 2);
    }
  });

  test("a zero cubic still needs a bound over the whole of a possible touch", (): void => {
    const length: number = 1 / 4096;
    for (const peak of [0.25, 2]) {
      const force = counted((t) => peak * Math.max(0, 1 - Math.abs(24 * t / length - 1)));
      const fit = fitForces(force.read, 3, [0, length], null, [1], (from, to) => ({
        smooth: Infinity, rough: 0, chord: 2,
        magnitude: to - from > length / 8 ? 2 : from >= length / 12 ? 0 : peak,
      }));
      assert.equal(fit.open, peak > 1 ? 0 : null);
      assert.equal(force.reads, 7);
    }
  });

  test("six chords certify a bounded bend and leave an unseen pulse open", (): void => {
    const length: number = 1 / 4096;
    for (const size of [0.1, 2]) {
      // All seven probes vanish. Each chord can miss a whole half wave.
      const pulse = counted((second) => size * Math.sin(6 * Math.PI * second / length));
      const fit = fitForces(pulse.read, 3, [0, length], null, [1],
        () => ({ smooth: Infinity, rough: 0, chord: size * (1 + 1e-10) }));
      assert.equal(fit.open, size > 1 ? 0 : null);
      assert.equal(pulse.reads, 7);
      assert.ok(Math.abs(valueAt(fit, length / 12)) < 1e-10);
    }
  });

  test("a smooth turn can certify the fitted cubic when its chords miss", (): void => {
    const length: number = 1 / 4096;
    const force = counted((second) => 1000 * (second / length) * (second / length));
    const fit = fitForces(force.read, 3, [0, length], null, [1],
      (from, to) => ({ smooth: to - from > length / 4 ? Infinity : 0, rough: 0, chord: 250 }));
    assert.equal(fit.open, null);
    assert.equal(fit.coefficients.length, 1);
    assert.equal(force.reads, 7 + 2 * 6);
  });

  test("the first dry mark within wave uncertainty still gives a bounded exit", (): void => {
    const depth = (second: number): number => 0.5 - second;
    const error: number = 1e-13;
    const answer = findImmersion(depth, (from) => depth(from) + error,
      (_, to) => -depth(to) + error, [0, 0.5, 0.5 + Number.EPSILON, 1]);
    assert.equal(answer.open, null);
    assert.equal(answer.second, null);
    assert.ok(answer.dry !== undefined && answer.dry > 0.5 && answer.dry - 0.5 <= 1 / 1_073_741_824);
    const touch: number = 0.5 + 2 ** -34;
    const back = (t: number): number => t >= 0.5 && t < touch ? -1 : 1;
    const step = findImmersion(back, back, (from) => -back(from), [0, 0.5, touch, 1]);
    assert.equal(step.second, touch);
    assert.equal(step.open, null);
  });

  test("a witness closes only a passing bracket within the requested width", (): void => {
    const width: number = 1 / 1024;
    const read = (second: number): number => second - 0.63;
    const near = findPassing(read, (_, end) => read(end) + width / 8, [0, 1], width);
    assert.equal(near.open, null);
    assert.ok(near.second !== null && near.second > 0.63 && near.second - 0.63 <= width);
    const hidden = findPassing(read, (start, end) => start <= 0.1 && end >= 0.1 ? 1 : read(end), [0, 1], width);
    assert.ok(hidden.open !== null && hidden.open <= 0.1);
    assert.ok(hidden.second !== null && hidden.second > 0.63);
  });

  test("shorter pieces can prove a fit whose rates are initially unbounded", (): void => {
    const force = counted((second) => second);
    const fit = fitForces(force.read, 3, [0, 1], null, [1e-6],
      (from, to) => ({ smooth: to - from > 0.25 ? Infinity : 0, rough: 0 }));
    assert.equal(fit.open, null);
    assert.equal(fit.miss, null);
    assert.equal(fit.coefficients.length, 4);
    const unknown = fitForces(force.read, 3, [0, 1], null, [1e-6],
      () => ({ smooth: Infinity, rough: 0 }));
    assert.equal(unknown.open, 0);
    assert.ok(unknown.coefficients.length <= 32);
  });

  test("a crossing refines only its own sign between shared marks", (): void => {
    for (const count of [16, 32])
      for (const inclusive of [false, true]) {
        let other: number = 0;
        let reads: number = 0;
        const own = counted((second) => (inclusive ? second <= 0.3 : second < 0.3) ? 0 : 1);
        const signs = (second: number, index?: number): number[] => {
          const read = (k: number): number => {
            ++reads;
            if (k === count - 1) return inclusive ? second - 0.3 : 0.3 - second;
            // Before the split only the crossing search probes inside this interval.
            if (second > 0.26 && (inclusive ? second <= 0.3 : second < 0.3)) ++other;
            return 1;
          };
          return index === undefined ? Array.from({ length: count }, (_, k) => read(k)) : [read(index)];
        };
        const full = fitForces(own.read, 3, [0, 1], (second) => signs(second), [1e-6]);
        assert.ok(reads > 10 * count + 64, "the ten-mark estimate omits slope probes");
        assert.ok(other > 0, "the unfocused reader visits unrelated signs during refinement");
        reads = 0;
        other = 0;
        const fit = fitForces(own.read, 3, [0, 1], signs, [1e-6]);
        assert.deepEqual(fit, full);
        assert.equal(fit.miss, null);
        assert.equal(fit.times.length, 3);
        assert.ok(Math.abs(fit.times[1]! - 0.3) < 1e-9);
        assert.equal(other, 0);
        // Each span has five marks and two slope probes per quarter.
        // The two spans share the last mark. Only one sign needs a root.
        assert.ok(reads <= 25 * count + 64, String(reads));
      }
  });

  test("writes a cubic force in one piece from its ends, thirds and three looks", (): void => {
    let reads: number = 0;
    const fit = fitForces(
      (t, out) => {
        ++reads;
        out[0] = 2 + 3 * t - 4 * t * t + 0.5 * t * t * t;
        out[1] = -1 + 2 * t;
        out[2] = 5;
      },
      3,
      [0, 2],
      null,
      [1e-6],
    );
    assert.equal(fit.coefficients.length, 1);
    assert.deepEqual(fit.times, [0, 2]);
    assert.equal(fit.miss, null);
    assert.equal(reads, 7);
    assert.deepEqual([...fit.coefficients[0]!.subarray(8)], [5, 0, 0, 0]);
  });

  test("does not take a force that is odd about the middle of its time for a cubic", (): void => {
    // The ends, thirds and middle of a whole turn lie on one cubic, which misses it by a fifth at a sixth of the time.
    const force = (second: number): number => Math.sin(2 * Math.PI * second);
    const own = counted(force);
    const fit = fitForces(own.read, 3, [0, 1], null, [1e-3]);
    assert.equal(fit.miss, null);
    assert.ok(fit.coefficients.length > 1, "one piece");
    for (let i: number = 0; i <= 500; ++i)
      assert.ok(Math.abs(valueAt(fit, i / 500) - force(i / 500)) <= 1.001e-3, `missed at ${i / 500}`);
    // Seven for the first piece, six for each split and one for the end of a first half that was split again.
    const splits: number = fit.coefficients.length - 1;
    assert.ok(own.reads >= 7 + 6 * splits && own.reads < 7 + 7 * splits, `${own.reads} readings for ${splits} splits`);
  });

  test("ends its pieces on both sides of each change of sign", (): void => {
    // It pushes from 0.3 s on and is let go at 0.7 s, where it jumps.
    const force = (second: number): number => (second <= 0.3 || second >= 0.7 ? 0 : 1 + 10 * (second - 0.3));
    const own = counted(force);
    const asked: number[] = [];
    const fit = fitForces(own.read, 3, [0, 1], (second) => {
      asked.push(second);
      return [second - 0.3, 0.7 - second];
    }, [1e-6]);
    assert.equal(fit.miss, null);
    assert.equal(fit.coefficients.length, 3);
    for (const [index, wanted] of [0, 0.3, 0.7, 1].entries())
      assert.ok(Math.abs(fit.times[index]! - wanted) <= 1e-9, `${fit.times[index]} instead of ${wanted}`);
    assert.equal(new Set(asked).size, asked.length, "a second was asked twice");
    for (const [second, wanted] of [[0.2999, 0], [0.3001, 1.001], [0.6999, 4.999], [0.7001, 0]] as const)
      assert.ok(Math.abs(valueAt(fit, second) - wanted) <= 1e-6, `${valueAt(fit, second)} at ${second} s`);
  });

  test("caps pieces and read evaluations on a non-dyadic un-signaled step discontinuity without runaway bisection", (): void => {
    const own = counted((second) => (second < 0.3 ? 0 : 100));
    const fit = fitForces(own.read, 3, [0, 1], null, [1e-3]);
    assert.ok(fit.coefficients.length <= 128, `expected bounded piece count, got ${fit.coefficients.length}`);
    assert.ok(own.reads <= 600, `expected bounded reads on discontinuity, got ${own.reads}`);
    assert.ok(fit.miss !== null && fit.miss.error > 1);
  });

  test("handles a dyadic midpoint step jump cleanly without overshoot", (): void => {
    const fit = fitForces(counted((second) => (second < 0.5 ? 0 : 100)).read, 3, [0, 1], null, [1e-3]);
    assert.equal(fit.miss, null);
    for (let i: number = 0; i <= 100; ++i) {
      const approx: number = valueAt(fit, i / 100);
      assert.ok(approx >= -1e-6 && approx <= 100 + 1e-6, `overshoot at t=${i / 100}: ${approx}`);
    }
  });

  test("converges within tolerance on a smooth narrow peak without false stall termination", (): void => {
    const peak = (t: number): number => 1 / ((t - 0.3) * (t - 0.3) + 0.0005);
    const fit = fitForces(counted(peak).read, 3, [0, 1], null, [0.5]);
    assert.equal(fit.miss, null);
    assert.ok(fit.coefficients.length <= 512);
    for (let i: number = 0; i <= 200; ++i)
      assert.ok(Math.abs(valueAt(fit, i / 200) - peak(i / 200)) <= 0.5, `miss at t=${i / 200}`);
  });

  test("isolates both crossings of a narrow edge-adjacent one-turn sign pulse without missing the force", (): void => {
    const sign = (t: number): number => {
      const u: number = (t - 0.25004) / 0.00002;
      return 1 - u * u;
    };
    const own = counted((t) => (sign(t) > 0 ? 1 : 0));
    const fit = fitForces(own.read, 3, [0, 1], (t) => [sign(t)], [1e-6]);
    assert.equal(fit.miss, null);
    assert.equal(fit.coefficients.length, 3);
    assert.ok(Math.abs(fit.times[1]! - 0.25002) <= 1e-8, `rise at ${fit.times[1]}`);
    assert.ok(Math.abs(fit.times[2]! - 0.25006) <= 1e-8, `fall at ${fit.times[2]}`);
    assert.ok(Math.abs(valueAt(fit, 0.25004) - 1) <= 1e-6);
    assert.ok(Math.abs(valueAt(fit, 0.25) - 0) <= 1e-6);
    assert.ok(Math.abs(valueAt(fit, 0.26) - 0) <= 1e-6);
  });

  test("#8719: smooth C0 force bend stops at certified smooth width with fewer sign reads while step jumps still refine to 2^-30", (): void => {
    // Smooth C0 force bend: continuous across t=0.37 (0 before, 2*(t-0.37) after),
    // triggered by a non-smooth indicator sign (step sign -> bisection fallback) so
    // refining to 2^-30 would take ~30 sign evaluations whereas certified smooth width stops early.
    let smoothSignReads: number = 0;
    const smoothForce = (t: number): number => (t <= 0.37 ? 0 : 2 * (t - 0.37));
    const smoothFit = fitForces(
      counted(smoothForce).read,
      3,
      [0, 1],
      (t) => {
        ++smoothSignReads;
        return [t < 0.37 ? -1 : 1];
      },
      [0.01],
    );
    assert.equal(smoothFit.miss, null);
    assert.equal(smoothFit.coefficients.length, 2);
    // Pointwise error stays strictly within 0.01 across the entire interval, and integrated impulse error stays tiny.
    let maxErr: number = 0;
    let integratedErr: number = 0;
    const samples: number = 2000;
    for (let i: number = 0; i <= samples; ++i) {
      const t: number = i / samples;
      const err: number = Math.abs(valueAt(smoothFit, t) - smoothForce(t));
      if (err > maxErr) maxErr = err;
      integratedErr += err / samples;
    }
    assert.ok(maxErr <= 0.01, `smooth bend max pointwise error ${maxErr} > 0.01`);
    assert.ok(integratedErr <= 1e-4, `smooth bend integrated error ${integratedErr} > 1e-4`);

    // Discontinuous jump control on the exact same step sign: force jumps by 1.0 > 0.01,
    // so fitForces MUST refine all the way to 2^-30 s (strictly more sign reads and < 1e-9 knot error).
    let jumpSignReads: number = 0;
    const jumpForce = (t: number): number => (t < 0.37 ? 0 : 1);
    const jumpFit = fitForces(
      counted(jumpForce).read,
      3,
      [0, 1],
      (t) => {
        ++jumpSignReads;
        return [t < 0.37 ? -1 : 1];
      },
      [0.01],
    );
    assert.equal(jumpFit.miss, null);
    assert.ok(Math.abs(jumpFit.times[1]! - 0.37) < 1e-8, `jump knot drifted to ${jumpFit.times[1]}`);
    assert.ok(
      smoothSignReads < jumpSignReads,
      `expected smooth C0 bend (${smoothSignReads} sign reads) < step jump (${jumpSignReads} sign reads)`,
    );
  });
});
