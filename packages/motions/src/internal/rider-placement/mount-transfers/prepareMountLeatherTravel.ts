import type { IAutoMovieAffordance } from "@automovie/interface";

/**
 * The leather travel that hangs a tread at the rider's ankle bone with the
 * leg hanging out of the iron, the length riders set before mounting: the
 * tread's drop below its default is the tread's height over the ankle bone,
 * clamped to the leather's range, `[-reverse, travel]`. At rest the leather
 * hangs plumb, so its travel lowers the tread by exactly that many metres.
 * Parameter leather: The leather slider.
 * Parameter tread: The tread's height at zero leather travel, world metres.
 * Parameter ankle: The hanging ankle bone's height, world metres.
 * Returns: The leather's travel, metres.
 */
export function prepareMountLeatherTravel(
  leather: IAutoMovieAffordance,
  tread: number,
  ankle: number,
): number {
  return Math.min(leather.travel ?? 0, Math.max(-(leather.reverse ?? 0), tread - ankle));
}
