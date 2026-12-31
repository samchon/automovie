import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IBeamResponse } from "./IBeamResponse";
import { measureBeam } from "./measureBeam";
import { respondBeamMode } from "./respondBeamMode";

/** A bare cylinder whose bending stiffness is a quarter of pi newton square metres and whose metre weighs pi kilograms. */
const CYLINDER = { length: 1, radius: 1, tip: 1, stiffness: 1, density: 1, area: 0, drag: 1 };
/** The square of the first rate of a beam is this times the fourth power of its root. */
const UNIT: number = 1 / 4;

describe("respondBeamMode", () => {
  it("keeps the answer of a cylinder with all its modes within the stated share for gusts up to its own rate", () => {
    const modes = listModes(40);
    // The modes together give the static answer, and their magnitudes sum to less than 1.11 of it.
    assert.ok(Math.abs(modes.reduce((sum, { share }) => sum + share, 0) - 1) < 1e-5);
    assert.ok(modes.reduce((sum, { share }) => sum + Math.abs(share), 0) < 1.11);
    for (const damping of [0.05, 0.2, 1, 3]) {
      const beam: IBeamResponse = measureBeam({ ...CYLINDER, damping }, []);
      const first: number = modes[0]!.rate;
      assert.ok(beam.omega < first && Math.abs(beam.omega / first - 0.4926) < 1e-4);
      for (const x of [0, 0.01, 0.1, 0.4, 0.8, 1]) {
        const rate: number = x * beam.omega;
        const { gain, lag } = respondBeamMode(beam, rate);
        let [real, imaginary] = [-gain * Math.cos(lag), gain * Math.sin(lag)];
        for (const mode of modes) {
          const { inPhase, outOfPhase } = answer(rate / mode.rate, damping);
          real += mode.share * inPhase;
          imaginary -= mode.share * outOfPhase;
        }
        const share: number =
          (x * Math.sqrt(x * x + 4 * damping * damping)) / Math.hypot(1 - x * x, 2 * damping * x);
        assert.ok(Math.hypot(real, imaginary) <= 2.11 * share + 1e-5, `${damping} ${x}`);
      }
    }
  });

  it("is never faster than the bare beam, and falls further behind it the more the beam thins towards its tip", () => {
    assert.ok(Math.abs(firstRate(1) / listModes(1)[0]!.rate - 1) < 1e-4);
    let before: number = 0.4927;
    for (const tip of [1, 0.5, 0.2]) {
      const share: number = measureBeam({ ...CYLINDER, tip, damping: 0.2 }, []).omega / firstRate(tip);
      assert.ok(share > 0 && share < before, `${tip}: ${share}`);
      before = share;
    }
  });
});

/**
 * The first rate of the bare beam with another radius at its tip. The weight of a shape bends the beam into the next
 * shape, and these shapes near that of the slowest swing.
 */
function firstRate(tip: number): number {
  const count: number = 400;
  const step: number = 1 / count;
  const radii = Array.from({ length: count }, (_, i) => 1 - ((1 - tip) * (i + 0.5)) / count);
  let shape: readonly number[] = radii.map((_, i) => ((i + 0.5) / count) ** 2);
  let rate: number = 0;
  for (let round: number = 0; round < 40; ++round) {
    let force: number = 0;
    let moment: number = 0;
    const bends: number[] = radii.map(() => 0);
    for (let i: number = count - 1; i >= 0; --i) {
      const square: number = radii[i]! * radii[i]!;
      const piece: number = Math.PI * square * shape[i]! * step;
      bends[i] = (moment + (force * step) / 2 + (piece * step) / 8) / ((Math.PI / 4) * square * square);
      moment += force * step + (piece * step) / 2;
      force += piece;
    }
    let place: number = 0;
    let slope: number = 0;
    const next: number[] = bends.map((bend) => {
      const middle: number = place + (slope * step) / 2 + (bend * step * step) / 8;
      place += slope * step + (bend * step * step) / 2;
      slope += bend * step;
      return middle;
    });
    // The tip of the last shape stood one metre out.
    rate = Math.sqrt(1 / place);
    shape = next.map((out) => out / place);
  }
  return rate;
}

/** The parts of the answer of a damped mode in phase with its load and a quarter turn behind it. */
function answer(x: number, damping: number): { readonly inPhase: number; readonly outOfPhase: number } {
  const [stiff, damped] = [1 - x * x, 2 * damping * x];
  const size: number = stiff * stiff + damped * damped;
  return { inPhase: stiff / size, outOfPhase: damped / size };
}

/**
 * The rates of a cylinder that is held at one end, and the share of each mode in the slope of its tip under an even load.
 *
 * The roots solve `cos r cosh r = -1`. With `c = (cosh r + cos r) / (sinh r + sin r)` a mode adds
 * `24 c² / r⁴` of the static slope, with turning signs.
 */
function listModes(count: number): readonly { readonly rate: number; readonly share: number }[] {
  return Array.from({ length: count }, (_, i) => {
    // Divided by cosh r, the equation has one root between two neighbouring multiples of pi.
    const miss = (r: number): number => (i % 2 === 0 ? 1 : -1) * (Math.cos(r) + 1 / Math.cosh(r));
    let [low, high] = [i * Math.PI, (i + 1) * Math.PI];
    if (i === 0) low = 1;
    for (let round: number = 0; round < 80; ++round) {
      const middle: number = (low + high) / 2;
      if (miss(middle) > 0) low = middle;
      else high = middle;
    }
    const root: number = (low + high) / 2;
    const c: number = (Math.cosh(root) + Math.cos(root)) / (Math.sinh(root) + Math.sin(root));
    return {
      rate: root * root * Math.sqrt(UNIT),
      share: ((i % 2 === 0 ? 1 : -1) * 24 * c * c) / root ** 4,
    };
  });
}
