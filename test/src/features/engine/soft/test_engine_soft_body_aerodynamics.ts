import { AutoMovieEngineSoftBody } from "@automovie/engine";
import type {
  IAutoMovieSoftAerodynamics,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { softPanel } from "../../internal/softPanel";

/**
 * Check a unit sheet's aerodynamic motion under known air velocities.
 *
 * Scenarios:
 * 1. Two half-square-metre triangles share the normal load by incidence.
 *    One-sided wind leaves their backs still, and two-sided wind pushes them.
 * 2. At 45 degrees to the sheet, lift alone acts perpendicular to the flow.
 * 3. Linear wind shear loads the triangles at their different centroid heights.
 * 4. With mass proportional to incidence, the entire sheet translates and
 *    reduces the next impulse by its velocity relative to the air. A reverse
 *    seek recovers the first impulse.
 * 5. A negative coefficient and an inadmissible wind report their input paths.
 */
export function test_engine_soft_body_aerodynamics(): void {
  const domain: IAutoMovieSoftBodyDomain = softPanel({
    columns: 2,
    rows: 2,
    origin: { x: 0, y: 2, z: 0 },
    spacing: { u: 1, v: 1 },
  });
  domain.solver.gravity = { x: 0, y: 0, z: 0 };
  domain.solver.stiffness = { structural: 0, shear: 0, bend: 0 };
  domain.mass = [1, 1, 1, 1];
  const dt: number = domain.solver.fixedStepDuration;
  const rho: number = 1.225;
  const incidence: readonly number[] = [1, 2, 2, 1];
  const front: IAutoMovieSoftAerodynamics = {
    wind: { mean: { x: 0, y: 0, z: -2 } },
    drag: 1,
    lift: 0,
    twoSided: false,
  };
  function prepare(
    aerodynamics: IAutoMovieSoftAerodynamics,
    mass: number[] = domain.mass,
  ): (step: number) => IAutoMovieSoftBodyState {
    const input: IAutoMovieSoftBodyDomain = { ...domain, mass, aerodynamics };
    TestValidator.predicate(
      "admit the sheet and its wind",
      AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain: input }).success,
    );
    return AutoMovieEngineSoftBody.prepareSimulateSoftBody(input);
  }
  function displacement(
    state: IAutoMovieSoftBodyState,
    label: string,
    x: readonly number[],
    z: readonly number[],
  ): void {
    TestValidator.predicate(
      label,
      state.positions.every((coordinate: number, i: number): boolean => {
        const particle: number = Math.floor(i / 3);
        const axis: number = i % 3;
        const delta: number = axis === 0
          ? x[particle]!
          : axis === 2
            ? z[particle]!
            : 0;
        return nclose(coordinate, domain.rest[i]! + delta, 1e-12);
      }),
    );
  }

  const still: readonly number[] = [0, 0, 0, 0];
  // At 2 m/s the dynamic pressure times one triangle's area is rho newtons.
  const movement: number[] = incidence.map(
    (faces) => (faces * rho * dt * dt) / 3,
  );
  displacement(
    prepare(front)(1),
    "front drag reaches every corner",
    still,
    movement.map((d) => -d),
  );
  const back: IAutoMovieSoftAerodynamics = {
    ...front,
    wind: { mean: { x: 0, y: 0, z: 2 } },
  };
  displacement(
    prepare(back)(1),
    "one-sided drag leaves the back still",
    still,
    still,
  );
  displacement(
    prepare({ ...back, twoSided: true })(1),
    "two-sided drag pushes from the back",
    still,
    movement,
  );

  // A 45 degree flow (2, 0, -2) at lift coefficient one produces
  // (-rho/sqrt(2), 0, -rho/sqrt(2)) newtons per face in the shared lift law.
  const lifted: number[] = movement.map((d) => -d / Math.SQRT2);
  displacement(
    prepare({
      ...front,
      drag: 0,
      lift: 1,
      wind: { mean: { x: 2, y: 0, z: -2 } },
    })(1),
    "lift is perpendicular to the air flow",
    lifted,
    lifted,
  );

  const top: number = (-rho * (5 / 3) ** 2 * dt * dt) / 12;
  const bottom: number = (-rho * (4 / 3) ** 2 * dt * dt) / 12;
  displacement(
    prepare({
      ...front,
      wind: { ...front.wind, shear: { height: 2, exponent: 1 } },
    })(1),
    "each face sees the air speed at its centroid",
    still,
    [top, top + bottom, top + bottom, bottom],
  );

  const translate: (step: number) => IAutoMovieSoftBodyState = prepare(
    front,
    [1, 2, 2, 1],
  );
  const firstSpeed: number = (rho * dt) / 3;
  const secondSpeed: number =
    firstSpeed + (rho * (2 - firstSpeed) ** 2 * dt) / 12;
  displacement(
    translate(2),
    "start-of-step relative air speed sets the second impulse",
    still,
    still.map(() => -(firstSpeed + secondSpeed) * dt),
  );
  displacement(
    translate(1),
    "reverse seek reproduces the first impulse",
    still,
    still.map(() => -firstSpeed * dt),
  );

  const malformed = AutoMovieEngineSoftBody.validateSoftBodyDomain({
    domain: {
      ...domain,
      aerodynamics: {
        ...front,
        drag: -1,
        wind: { ...front.wind, shear: { height: 0, exponent: 1 } },
      },
    },
  });
  TestValidator.predicate(
    "refuse the coefficient and wind at their paths",
    !malformed.success &&
      malformed.violations.some(
        ({ path }) => path === "$input.aerodynamics.drag",
      ) &&
      malformed.violations.some(
        ({ path }) => path === "$input.aerodynamics.wind.shear.height",
      ),
  );
}
