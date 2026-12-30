import { AutoMovieGeometryPhysicalInertiaTensor } from "@automovie/geometry";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieRigMass,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Combine composite rigid parts stated in one common frame into a single mass,
 * centre of mass, and inertia tensor about that centre.
 *
 * The centre is the mass-weighted mean of part centres. Each part inertia is
 * rotated into the common axes and shifted to the composite centre by the
 * parallel-axis theorem. An empty list or parts with zero total mass yield
 * zero mass, origin centre, and zero inertia.
 *
 * @reference Goldstein, Poole and Safko, Classical Mechanics, 3rd ed.,
 *   Addison-Wesley, 2002, Ch. 5: composite rigid-body centre of mass, tensor
 *   frame rotation, and the parallel-axis theorem.
 */
export function combineLinkMass(
  parts: readonly IAutoMovieCombinePhysicalMassProperties.IPart[],
): IAutoMovieRigMass {
  let mass: number = 0;
  let sx: number = 0;
  let sy: number = 0;
  let sz: number = 0;
  for (const { mass: weight, centerOfMass } of parts) {
    mass += weight;
    sx += centerOfMass.x * weight;
    sy += centerOfMass.y * weight;
    sz += centerOfMass.z * weight;
  }
  if (mass === 0)
    return {
      mass, centre: { x: 0, y: 0, z: 0 },
      moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 },
    };
  const inverse: number = 1 / mass;
  const centre: IAutoMovieVector3 = { x: sx * inverse, y: sy * inverse, z: sz * inverse };
  const [x, y, z] = AutoMovieGeometryPhysicalInertiaTensor.prepareCompute(
    parts,
  )(parts, centre) as [
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
  return {
    mass,
    centre,
    moments: { x: x[0], y: y[1], z: z[2] },
    products: { x: y[2], y: z[0], z: x[1] },
  };
}
