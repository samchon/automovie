import type {
  IAutoMovieRigMass,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { WATER } from "./WATER";
import { measureSolid } from "./measureSolid";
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
  const spheres: [number, number, number, number][] = [];
  let volume: number = 0;
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (const solid of solids) {
    const sphere = readSolidSphere(solid);
    if (sphere === null) continue;
    spheres.push(sphere);
    x += sphere[0];
    y += sphere[1];
    z += sphere[2];
    volume += measureSolid(solid, false).volume;
  }
  const mass: number = spheres.length === 0 ? 0 : volume > 0 ? WATER * volume : 1;
  if (spheres.length > 0) {
    x /= spheres.length;
    y /= spheres.length;
    z /= spheres.length;
  }
  let radius: number = 0;
  for (const [a, b, c, wide] of spheres) {
    const dx: number = a - x;
    const dy: number = b - y;
    const dz: number = c - z;
    radius = Math.max(radius, wide + Math.sqrt(dx * dx + dy * dy + dz * dz));
  }
  const even: number = BALL * mass * radius * radius;
  return {
    mass,
    centre: { x, y, z },
    moments: { x: even, y: even, z: even },
    products: { x: 0, y: 0, z: 0 },
  };
}
