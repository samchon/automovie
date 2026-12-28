import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IGustWave } from "../wind/IGustWave";
import { drawGusts } from "../wind/drawGusts";

/**
 * Prepare how a stream changes with the place and the second beside its mean.
 *
 * Gusts are the waves of {@link drawGusts}, which the mean stream carries along, equal
 * across it.
 *
 * @returns The factor of the mean stream by the way along it and the height above the
 *   surface, both in metres, or `null` when it is 1 everywhere.
 * @reference NREL/TP-5000-60429, equation 4-2: the growth with the height.
 */
export function prepareStream(
  { flow, shear, gusts }: Pick<AutoMoviePhysicsInfluencePreparing.ILaw.IFluid, "flow" | "shear" | "gusts">,
): ((along: number, height: number, second: number) => number) | null {
  const speed: number = Math.sqrt(
    flow.x * flow.x + flow.y * flow.y + flow.z * flow.z,
  );
  const grows: boolean = speed > 0 && shear !== undefined && shear.exponent > 0;
  const swells: boolean = speed > 0 &&
    gusts !== undefined &&
    gusts.intensity > 0;
  if (!grows && !swells) return null;

  const waves: readonly IGustWave[] = swells ? drawGusts(gusts!) : [];
  const reference: number = grows ? shear!.reference : 1;
  const exponent: number = grows ? shear!.exponent : 0;
  const gustLength: number = swells ? gusts!.length : 1;
  return (along, height, second): number => {
    const growth: number = !grows
      ? 1
      : height <= 0
        ? 0
        : Math3.pow(height / reference, exponent);
    if (growth === 0 || waves.length === 0) return growth;
    const way: number = (along - speed * second) / gustLength;
    let swell: number = 1;
    for (const { amplitude, number, phase } of waves)
      swell += amplitude * Math3.cos(number * way + phase);
    return growth * swell;
  };
}
