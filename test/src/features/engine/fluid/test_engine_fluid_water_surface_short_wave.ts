import { AutoMovieEngineWaterSurface } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Resolve a short wave's normal even below film position resolution.
 *
 * Scenarios:
 * 1. At a known rest label, a 90-degree phase moves the water horizontally
 *    by less than a millimetre. The world read recovers its height and normal.
 * 2. A bound ground returns the same known geometry through both lookup forms.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Reads the Eulerian geometry and the paired and separate ground queries from one public preparation.
 * @evidence contracts/development/testing.md#independent-expectations At quadrature the vertical displacement is zero, the horizontal Jacobian is one and the vertical derivative is minus the steepness.
 * @evidence contracts/development/common.md#meaningful-documentation Identifies why a film-scale position error can hide an incorrect normal.
 */
export function test_engine_fluid_water_surface_short_wave(): void {
  const wavelength: number = 0.012;
  const wavenumber: number = (2 * Math.PI) / wavelength;
  const level: number = 2;
  const steepness: number = 0.35;
  const amplitude: number = steepness / wavenumber;
  // A half-degree phase error moves height by less than amplitude * π/360.
  const heightTolerance: number = 6e-6;
  const prepared = AutoMovieEngineWaterSurface.prepare({
    type: "gerstner",
    level,
    waves: [
      {
        amplitude,
        length: wavelength,
        direction: { x: 1, y: 0, z: 0 },
        phase: 90,
        steepness,
      },
    ],
  });
  if (!prepared.success) throw new Error(prepared.fix);

  const displacedX: number = -amplitude;
  const norm: number = Math.hypot(steepness, 1);
  const expected: IAutoMovieVector3 = {
    x: steepness / norm,
    y: 1 / norm,
    z: 0,
  };
  const surface = prepared.value.at(displacedX, 0, 0);
  TestValidator.predicate("world geometry at the displaced quadrature", () =>
    nclose(surface.height, level, heightTolerance) &&
    vclose(surface.normal, expected, 0.001),
  );

  const ground = prepared.value.ground(0);
  const paired = ground.sample!(displacedX, 0);
  const normal = ground.normal!(displacedX, 0);
  TestValidator.predicate("bound ground keeps the short-wave normal", () =>
    nclose(ground.height(displacedX, 0), level, heightTolerance) &&
    nclose(paired.height, level, heightTolerance) &&
    paired.normal !== null &&
    normal !== null &&
    vclose(paired.normal, expected, 0.001) &&
    vclose(normal, expected, 0.001),
  );
}
