import type {
  IAutoMovieRigMass,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { assumeMass } from "./assumeMass";
import { readSolidSphere } from "./readSolidSphere";

/**
 * Share of `m r²` that is the principal moment of inertia of a solid homogeneous
 * sphere about any diameter (`I = (2/5) m r²`; Goldstein, Poole and Safko,
 * *Classical Mechanics*, 3rd ed., ch. 5).
 */
const BALL: number = 2 / 5;

/** Assume the mass of a link whose rig states none: its solids in water, as an even ball around their middle. */
export function assumeLinkMass(
  solids: readonly IAutoMovieRigSolid[],
): IAutoMovieRigMass {
  const spheres = solids.map(readSolidSphere).filter(
    (sphere) => sphere !== null,
  );
  const mass: number = spheres.length > 0 ? assumeMass(solids) : 0;
  const [x, y, z]: readonly number[] = [0, 1, 2].map(
    (axis) => spheres.reduce((sum, sphere) => sum + sphere[axis], 0) / Math.max(1, spheres.length),
  );
  const radius: number = Math.max(
    0,
    ...spheres.map(([a, b, c, wide]) => {
      const dx: number = a - x;
      const dy: number = b - y;
      const dz: number = c - z;
      return wide + Math.sqrt(dx * dx + dy * dy + dz * dz);
    }),
  );
  const even: number = BALL * mass * radius * radius;
  return {
    mass,
    centre: { x, y, z },
    moments: { x: even, y: even, z: even },
    products: { x: 0, y: 0, z: 0 },
  };
}
