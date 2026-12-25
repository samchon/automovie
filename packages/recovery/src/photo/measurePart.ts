import { measurePhotoPart } from "../internal/photo-part/measurePhotoPart";
import type { IFaceSiteTable } from "../internal/photo-runtime/face-fit/IFaceSiteTable";
import type { IPhotoPart } from "./IPhotoPart";
import type { IPhotoPartFit } from "./IPhotoPartFit";
import type { IPhotoPartOptions } from "./IPhotoPartOptions";
import type { IPhotoFacePoint } from "./runtime/structures/IPhotoFacePoint";

/**
 * Measure a rigid part of any subject from the points a detector marked on it.
 *
 * The known points of the part give its turn. Each measure is the distance of
 * two points, divided by the share of its direction that the photo shows. The
 * photo is read as a parallel projection, so a near camera widens what stands
 * in front.
 *
 * A field without an estimate has the first check it failed in `omissions`:
 * `depth`, `view`, a condition by name, `scale`, `landmarks`, `domain`.
 *
 * @param part Names, shape, conditions and measures of the part.
 * @param sites The detector's points of each name. Several points are averaged.
 * @param points The detector's points in photo pixels, NaN where it saw none.
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export function measurePart<Condition extends string>(
  part: IPhotoPart<Condition>,
  sites: IFaceSiteTable,
  points: readonly IPhotoFacePoint[],
  options: IPhotoPartOptions = {},
): IPhotoPartFit<Condition> {
  return measurePhotoPart(part, sites, points, options);
}
