import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { legBend } from "./legBend";

/** Forward kinematics of a two-link chain `[upper, lower]` bent by `angles`, normalized to unit length. */
function tipOf(
  links: readonly [number, number],
  { upper: hipDeg, lower: kneeDeg }: legBend.IAngles,
): { readonly drop: number; readonly drift: number } {
  const total: number = links[0] + links[1];
  const [u, l] = [links[0] / total, links[1] / total];
  const hip: number = AutoMovieGeometryMath.radians(hipDeg);
  const shank: number = AutoMovieGeometryMath.radians(kneeDeg - hipDeg);
  return {
    drop: u * AutoMovieGeometryMath.cos(hip) + l * AutoMovieGeometryMath.cos(shank),
    drift: u * AutoMovieGeometryMath.sin(hip) - l * AutoMovieGeometryMath.sin(shank),
  };
}

describe("Two-link limb flexion warm-start", (): void => {
  test("solves unequal link proportions so the end stays on the plumb line at the lifted drop", (): void => {
    for (const [links, lift] of [
      [legBend.HUMAN_LINKS, 0.05],
      [legBend.HUMAN_LINKS, 0.25],
      [[0.6, 0.4] as const, 0.1],
      [[0.35, 0.65] as const, 0.15],
    ] as const) {
      const angles = legBend(lift, links);
      const { drop, drift } = tipOf(links, angles);
      assert.ok(Math.abs(drop - (1 - lift)) <= 1e-12, `drop ${drop} vs ${1 - lift}`);
      assert.ok(Math.abs(drift) <= 1e-12, `drift ${drift}`);
      assert.ok(angles.lower >= legBend.STANCE - 1e-12);
    }
    // Unequal links do not assume knee = 2 * hip.
    const unequal = legBend(0.1, [0.6, 0.4]);
    assert.ok(Math.abs(unequal.lower - 2 * unequal.upper) > 5);
  });

  test("clamps small lifts to the dedicated knee stance flexion while keeping the end plumb", (): void => {
    const unequal = legBend(0, [0.6, 0.4], legBend.STANCE);
    assert.ok(Math.abs(unequal.lower - legBend.STANCE) <= 1e-9);
    assert.ok(Math.abs(tipOf([0.6, 0.4], unequal).drift) <= 1e-12);
    assert.ok(unequal.upper < legBend.STANCE / 2);
  });

  test("handles full fold of equal links without dividing by zero", (): void => {
    assert.deepEqual(legBend(1, [0.5, 0.5]), { upper: 90, lower: 180 });
  });
});
