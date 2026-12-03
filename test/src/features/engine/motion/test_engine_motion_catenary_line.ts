import { AutoMovieEngineMotionCatenary } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Pin an inextensible line read in arc metres.
 *
 * Scenarios:
 *
 * 1. Construct an inclined catenary of known radius from Routh's cosh.
 * 2. Reverse and scale it, and read the same distance after a different one.
 * 3. Check taut equality, the doubled fold and the short-span refusal.
 */
export function test_engine_motion_catenary_line(): void {
  const from: IAutoMovieVector3 = { x: 0, y: 2, z: 0 };
  const height: number = Math.cosh(2) - Math.cosh(1);
  const to: IAutoMovieVector3 = { x: 1.8, y: 2 + height, z: 2.4 };
  const length: number = Math.sinh(1) + Math.sinh(2);
  const prepare = AutoMovieEngineMotionCatenary.prepare;
  const result = prepare({ from, to, length });
  if (!result.success) throw new Error(result.fix);
  const line: AutoMovieEngineMotionCatenary.ICurve = result.value;
  const distance: number = Math.sinh(1) + Math.sinh(0.5);
  const point: IAutoMovieVector3 = {
    x: 0.9,
    y: 2 + Math.cosh(0.5) - Math.cosh(1),
    z: 1.2,
  };
  const tangent: IAutoMovieVector3 = {
    x: 0.6 / Math.cosh(0.5),
    y: Math.tanh(0.5),
    z: 0.8 / Math.cosh(0.5),
  };
  TestValidator.predicate(
    "radius, lowest point, metre sample and tangent",
    () =>
      !line.taut &&
      line.length === length &&
      nclose(line.parameter, 1, 1e-12) &&
      vclose(line.lowest, { x: 0.6, y: 3 - Math.cosh(1), z: 0.8 }, 1e-12) &&
      vclose(line.point(distance), point, 1e-12) &&
      vclose(line.tangent(distance), tangent, 1e-12),
  );
  TestValidator.predicate(
    "endpoint clamping and out-of-order reads",
    () =>
      vclose(line.point(length + 0.5), to, 0) &&
      vclose(line.point(-0.5), from, 0) &&
      vclose(line.point(distance), point, 1e-12),
  );
  const reversed = prepare({ from: to, to: from, length });
  const scaled = prepare({
    from: { x: 4, y: 4, z: 7 },
    to: { x: 7.6, y: 4 + 2 * height, z: 11.8 },
    length: length * 2,
  });
  TestValidator.predicate(
    "reversal and rigidly placed scale",
    () =>
      reversed.success &&
      scaled.success &&
      vclose(reversed.value.point(length - distance), point, 1e-12) &&
      vclose(
        reversed.value.tangent(length - distance),
        { x: -tangent.x, y: -tangent.y, z: -tangent.z },
        1e-12,
      ) &&
      nclose(scaled.value.parameter, 2, 1e-12) &&
      vclose(
        scaled.value.point(distance * 2),
        { x: 5.8, y: 2 * point.y, z: 9.4 },
        1e-12,
      ),
  );

  const taut = prepare({ from, to: { x: 3, y: -2, z: 0 }, length: 5 });
  TestValidator.predicate(
    "exact taut length",
    () =>
      taut.success &&
      taut.value.taut &&
      taut.value.parameter === Infinity &&
      vclose(taut.value.point(2), { x: 1.2, y: 0.4, z: 0 }, 1e-12) &&
      vclose(taut.value.tangent(0), { x: 0.6, y: -0.8, z: 0 }, 1e-12) &&
      vclose(taut.value.lowest, { x: 3, y: -2, z: 0 }, 0),
  );
  const doubled = prepare({ from, to: { x: 0, y: 0, z: 0 }, length: 4 });
  TestValidator.predicate(
    "doubled vertical line with exact fold at 3 m",
    () =>
      doubled.success &&
      doubled.value.parameter === 0 &&
      vclose(doubled.value.lowest, { x: 0, y: -1, z: 0 }, 0) &&
      vclose(doubled.value.point(1), { x: 0, y: 1, z: 0 }, 0) &&
      vclose(doubled.value.tangent(1), { x: 0, y: -1, z: 0 }, 0) &&
      vclose(doubled.value.point(3.5), { x: 0, y: -0.5, z: 0 }, 0) &&
      vclose(doubled.value.tangent(3), { x: 0, y: 1, z: 0 }, 0),
  );
  const steep = prepare({
    from,
    to: { x: 2, y: 2 + Math.cosh(3) - Math.cosh(1), z: 0 },
    length: Math.sinh(3) - Math.sinh(1),
  });
  TestValidator.predicate(
    "an external vertex leaves the endpoint lowest",
    () =>
      steep.success &&
      nclose(steep.value.parameter, 1, 1e-11) &&
      vclose(steep.value.lowest, from, 0),
  );
  const short = prepare({ from, to: { x: 3, y: -2, z: 0 }, length: 4 });
  TestValidator.predicate(
    "short line refuses with its 5 m minimum",
    () =>
      !short.success &&
      short.type === "span" &&
      short.axis === "length" &&
      short.value === 4 &&
      short.feasible?.minimum === 5 &&
      short.feasible.unit === "m",
  );
  const invalid = prepare({ from, to, length: 0 });
  TestValidator.predicate(
    "nonpositive length refuses",
    () =>
      !invalid.success &&
      invalid.type === "length" &&
      invalid.axis === "length" &&
      invalid.value === 0,
  );
  const numeric = prepare({
    from: { x: 0, y: 0, z: 0 },
    to: { x: Number.MIN_VALUE, y: 0, z: 0 },
    length: 2,
  });
  TestValidator.predicate(
    "unrepresentable positive radius refuses",
    () =>
      !numeric.success &&
      numeric.type === "precision" &&
      numeric.axis === "length",
  );
}
