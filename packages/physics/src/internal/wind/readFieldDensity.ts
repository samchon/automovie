import type { IPreparedWindField } from "./IPreparedWindField";
import type { IWindFinding } from "./IWindFinding";
import { tellWind } from "./tellWind";

/**
 * Read how dense the flow of a prepared field is, kilograms per cubic metre.
 *
 * A caller can make a field of its own, so its density is checked here and not where the
 * wind was read.
 *
 * @returns The density, or `undefined` for that of air at sea level.
 */
export function readFieldDensity(
  { density }: IPreparedWindField,
  told: IWindFinding[],
): number | undefined {
  if (density === undefined || density > 0) return density;
  tellWind(
    told, "wind", "field.density", density, "kg/m³", "a density above zero",
    "The density of air at sea level is taken.",
  );
  return undefined;
}
