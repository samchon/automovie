import { nclose } from "@automovie/config";
import { AutoMovieGeometryGravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsBalance } from "../../operations/AutoMoviePhysicsBalance";

test("exact nonlinear pendulum matches energy conservation and elliptic quarter-period across amplitudes", () => {
  const g: number = AutoMovieGeometryGravity.STANDARD;
  // Length g gives omega = 1 rad/s; drop g/2 gives air = 1 s.
  // At A = 0, quarter-period is exactly pi/2 and horizontal speed is 0.
  const rest = AutoMoviePhysicsBalance.harmonicRelease(0, g, g / 2);
  assert.ok(nclose(rest.release, Math.PI / 2, 1e-15));
  assert.ok(nclose(rest.air, 1, 1e-15));
  assert.equal(rest.distance, 0);
  assert.ok(nclose(rest.below, 1.5 * g, 1e-12));

  // At A = 1 rad, m = sin^2(0.5). Compute exact K(m) independently via the
  // power series DLMF 19.5.1: (pi / 2) * sum_{n>=0} ((2n-1)!!/(2n)!!)^2 m^n.
  function ellipticSeries(m: number): number {
    let sum: number = 1;
    let coeff: number = 1;
    let power: number = 1;
    for (let n: number = 1; n <= 40; ++n) {
      coeff *= (2 * n - 1) / (2 * n);
      power *= m;
      sum += coeff * coeff * power;
    }
    return (Math.PI / 2) * sum;
  }
  const angle: number = 1;
  const exactQuarterPeriod: number = ellipticSeries(Math.sin(angle / 2) ** 2);
  const exactSpeed: number = Math.sqrt(2 * g * g * (1 - Math.cos(angle)));
  for (const sign of [1, -1]) {
    const flight = AutoMoviePhysicsBalance.harmonicRelease(
      sign * g * Math.sin(angle),
      g * Math.cos(angle),
      g / 2,
    );
    assert.ok(nclose(flight.release, exactQuarterPeriod, 1e-12));
    assert.ok(nclose(flight.air, 1, 1e-12));
    assert.ok(nclose(flight.distance, sign * exactSpeed, 1e-12));
    assert.ok(nclose(flight.below, 1.5 * g, 1e-12));
  }

  // At A = pi/3, m = sin^2(pi/6) = 0.25, exact bottom speed = sqrt(g^2) = g.
  const sixty = AutoMoviePhysicsBalance.harmonicRelease(
    g * Math.sin(Math.PI / 3),
    g * Math.cos(Math.PI / 3),
    g / 2,
  );
  assert.ok(nclose(sixty.release, ellipticSeries(0.25), 1e-12));
  assert.ok(nclose(sixty.distance, g, 1e-12));

  // The time of a fall is the root of its height, so the greatest height still has one.
  const far = AutoMoviePhysicsBalance.harmonicRelease(0, g, Number.MAX_VALUE);
  assert.ok(nclose(far.air / (Math.SQRT2 * Math.sqrt(Number.MAX_VALUE / g)), 1, 1e-15));

  assert.throws(() => AutoMoviePhysicsBalance.harmonicRelease(1, 0, 1), RangeError);
  assert.throws(() => AutoMoviePhysicsBalance.harmonicRelease(1, -0.5, 1), RangeError);
  assert.throws(() => AutoMoviePhysicsBalance.harmonicRelease(1, 1, -1), RangeError);
});
