import { AutoMovieEngineSoftBody } from "@automovie/engine";
import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { softPanel } from "../../internal/softPanel";

/**
 * Measure the gas and ambient pressure balance of a closed octahedron.
 *
 * Scenarios:
 * 1. An octahedron of volume 4/3 m³ balances 4 J of gas at 3 Pa for 64 steps.
 * 2. In a vacuum its unit equator moves outward by the first pressure impulse.
 * 3. Admission rejects the same authored surface with its winding reversed.
 */
export function test_engine_soft_body_pressure_equilibrium(): void {
  const dt: number = 1 / 64;
  const domain: IAutoMovieSoftBodyDomain = softPanel({ columns: 4, rows: 3 });
  const ring: readonly (readonly [x: number, z: number])[] = [
    [1, 0],
    [0, -1],
    [-1, 0],
    [0, 1],
  ];
  domain.rest = octahedron(ring);
  domain.solver.fixedStepDuration = dt;
  domain.solver.gravity = { x: 0, y: 0, z: 0 };
  domain.solver.stiffness = { structural: 0, shear: 0, bend: 0 };
  domain.pressure = { closure: "sphere", amount: 4, ambient: 3 };
  TestValidator.predicate(
    "coincident pole rows are an admitted lattice closure",
    AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain }).success,
  );

  const volume: (position: ArrayLike<number>) => number =
    AutoMovieEngineSoftBody.prepareSoftBodyVolume(domain);
  const equilibrium: IAutoMovieSoftBodyState =
    AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(64);
  TestValidator.predicate(
    "volume within one percent",
    nclose(volume(equilibrium.positions), 4 / 3, (4 / 3) * 0.01),
  );

  domain.pressure = { ...domain.pressure, ambient: 0 };
  const inflated: IAutoMovieSoftBodyState =
    AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(1);
  // The four incident faces each supply one sixth of the outward x impulse
  // at 3 Pa. Its mass is 1/8 kg, so the initial x acceleration is 16 m/s².
  TestValidator.predicate(
    "outward displacement from the initial pressure",
    nclose(inflated.positions[12]!, 1 + 16 * dt * dt, 1e-12) &&
      volume(inflated.positions) > 4 / 3,
  );

  domain.rest = octahedron([...ring].reverse());
  TestValidator.predicate(
    "inside-out pressure enclosure is refused",
    !AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain }).success,
  );
}

function octahedron(ring: readonly (readonly [number, number])[]): number[] {
  return [
    ...ring.flatMap((): number[] => [0, -1, 0]),
    ...ring.flatMap(([x, z]): number[] => [x, 0, z]),
    ...ring.flatMap((): number[] => [0, 1, 0]),
  ];
}
