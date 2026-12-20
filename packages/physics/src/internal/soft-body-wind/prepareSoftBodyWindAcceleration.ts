import type { IAutoMovieSoftWind } from "@automovie/interface";

import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";

/**
 * Prepare the declared triangle gust, read at a fixed-clock time with the
 * existing binary64 ratio arithmetic.
 */
export function prepareSoftBodyWindAcceleration(
  domain: Pick<ISoftBodyDomainOrCloth, "wind">,
): (t: number) => number {
  const wind: IAutoMovieSoftWind | null = domain.wind;
  if (wind === null) return (): number => 0;
  const { gustHz, acceleration, gustAcceleration }: IAutoMovieSoftWind = wind;
  return (t: number): number => {
    const cycles: number = gustHz * t;
    const ratio: number = cycles - Math.floor(cycles);
    return acceleration + gustAcceleration * (4 * Math.abs(ratio - 0.5) - 1);
  };
}
