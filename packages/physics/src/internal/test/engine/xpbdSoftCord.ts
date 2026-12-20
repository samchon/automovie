import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";

import { softPanel } from "./softPanel";

/** Standard gravity, m/s^2 (CGPM 1901). */
const G: number = 9.80665;

/**
 * A straight XPBD cord of `links` segments and `length` metres along +x, its
 * ends free, at 240 Hz with 16 sweeps over 2,400 steps.
 */
export function xpbdSoftCord(links: number, length: number, overrides: Partial<IAutoMovieSoftBodyDomain>): IAutoMovieSoftBodyDomain {
  return softPanel({
    columns: 1,
    rows: links + 1,
    spacing: { u: 0, v: length / links },
    axisV: { x: 1, y: 0, z: 0 },
    overrides: {
      id: "cord",
      solver: {
        fixedStepDuration: 1 / 240,
        gravity: { x: 0, y: -G, z: 0 },
        drag: 4,
        iterations: 16,
        stiffness: { structural: 1, shear: 1, bend: 0 },
        compliance: { structural: 0, shear: 0, bend: 1e3 },
        referenceSpeed: 4,
        maxSteps: 2_400,
      },
      ...overrides,
    },
  });
}

/** Segments of the dropped coil. */
export const XPBD_SOFT_COIL_TURNS: number = 60;

/** Radius of the dropped coil's cord, metres. */
export const XPBD_SOFT_COIL_RADIUS: number = 0.01;

/**
 * A 60-segment helix of radius-0.01 cord dropped on the floor, self-colliding
 * with friction 0.3 over 480 steps.
 */
export function xpbdSoftCoil(): IAutoMovieSoftBodyDomain {
  const rest: number[] = [];
  for (let k: number = 0; k <= XPBD_SOFT_COIL_TURNS; ++k) {
    const angle: number = (k / 12) * 2 * Math.PI;
    rest.push(0.05 * Math.cos(angle), 0.2 + k * 0.0012, 0.05 * Math.sin(angle));
  }
  const base: IAutoMovieSoftBodyDomain = xpbdSoftCord(XPBD_SOFT_COIL_TURNS, 1, {});
  return {
    ...base,
    id: "coil",
    rest,
    mass: new Array(XPBD_SOFT_COIL_TURNS + 1).fill(0.01),
    colliders: [{ kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: 0 }],
    selfCollision: true,
    contact: { thickness: XPBD_SOFT_COIL_RADIUS, friction: 0.3 },
    solver: { ...base.solver, referenceSpeed: 2, maxSteps: 480 },
  };
}
