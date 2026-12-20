import type {
  IAutoMovieSoftWind,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";

/**
 * Normalize the admitted draught direction with the existing square-root
 * expression, or return zero for no wind.
 */
export function softBodyWindAxis(
  domain: Pick<ISoftBodyDomainOrCloth, "wind">,
): IAutoMovieVector3 {
  const wind: IAutoMovieSoftWind | null = domain.wind;
  if (wind === null) return { x: 0, y: 0, z: 0 };
  const length: number = Math.sqrt(
    wind.direction.x * wind.direction.x +
      wind.direction.y * wind.direction.y +
      wind.direction.z * wind.direction.z,
  );
  return {
    x: wind.direction.x / length,
    y: wind.direction.y / length,
    z: wind.direction.z / length,
  };
}
