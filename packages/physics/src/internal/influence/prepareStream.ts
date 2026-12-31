import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IWindShare } from "../wind/IWindShare";
import { prepareWindShare } from "../wind/prepareWindShare";
import type { IStreamShare } from "./IStreamShare";

/**
 * Prepare how a stream changes with the place and the second beside its mean, as a wind does.
 *
 * One draw of the gusts serves all bodies around which the fluid flows.
 *
 * @returns The factor, or `null` when it is 1 everywhere.
 */
export function prepareStream(
  { flow, shear, gusts }: Pick<AutoMoviePhysicsInfluencePreparing.ILaw.IFluid, "flow" | "shear" | "gusts">,
): IStreamShare | null {
  const speed: number = Math.sqrt(
    flow.x * flow.x + flow.y * flow.y + flow.z * flow.z,
  );
  const { harmonics, grow, swell }: IWindShare = prepareWindShare(
    speed,
    shear && { height: shear.reference, exponent: shear.exponent },
    gusts,
  );
  const grows: boolean = speed > 0 && shear !== undefined && shear.exponent > 0;
  if (!grows && harmonics.length === 0) return null;
  return Object.assign(
    (along: number, height: number, second: number): number => {
      const growth: number = grow(height);
      return growth === 0 ? 0 : growth * swell(along, second);
    },
    { harmonics },
  );
}
