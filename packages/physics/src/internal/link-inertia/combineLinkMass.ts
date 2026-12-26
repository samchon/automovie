import {
  AutoMovieGeometryPhysicalInertiaTensor,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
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
  let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const part of parts) {
    mass += part.mass;
    sum = AutoMovieGeometryVector3.add(
      sum,
      AutoMovieGeometryVector3.scale(part.centerOfMass, part.mass),
    );
  }
  const centre: IAutoMovieVector3 =
    mass === 0
      ? { x: 0, y: 0, z: 0 }
      : AutoMovieGeometryVector3.scale(sum, 1 / mass);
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
