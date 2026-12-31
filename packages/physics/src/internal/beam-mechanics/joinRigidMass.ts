import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRigMass, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Join two rigid masses stated in one frame.
 *
 * The inertia about the common centre is the sum of both inertias and that of
 * the reduced mass `m₁ m₂ / (m₁ + m₂)` at the distance between the centres.
 *
 * @reference Goldstein, Poole and Safko, Classical Mechanics, 3rd ed.,
 *   Addison-Wesley, 2002, Ch. 5: the parallel-axis theorem.
 */
export function joinRigidMass(
  one: IAutoMovieRigMass,
  other: IAutoMovieRigMass,
): IAutoMovieRigMass {
  const mass: number = one.mass + other.mass;
  const share: number = mass === 0 ? 0 : other.mass / mass;
  const reduced: number = one.mass * share;
  const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    other.centre,
    one.centre,
  );
  return {
    mass,
    centre: {
      x: one.centre.x + share * x,
      y: one.centre.y + share * y,
      z: one.centre.z + share * z,
    },
    moments: {
      x: one.moments.x + other.moments.x + reduced * (y * y + z * z),
      y: one.moments.y + other.moments.y + reduced * (z * z + x * x),
      z: one.moments.z + other.moments.z + reduced * (x * x + y * y),
    },
    products: {
      x: one.products.x + other.products.x - reduced * y * z,
      y: one.products.y + other.products.y - reduced * z * x,
      z: one.products.z + other.products.z - reduced * x * y,
    },
  };
}
