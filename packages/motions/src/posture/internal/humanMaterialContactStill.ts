import type { IAutoMovieMotionHumanPropReader } from "@automovie/interface";
import type { IHumanMaterialContactSite } from "./IHumanMaterialContactSite";
import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";

/*
 * A prepared site read once while its prop is proven at rest
 * (`IAutoMovieMotionHumanPropReader.restsThrough`): every second up to the
 * proven one gives the face read at the prepared second, which a rest
 * certificate makes the same value; later seconds and a prop not proven at
 * rest read the site as before.
 * Parameter reader: The prop's reader the site was prepared from.
 * Parameter site: The prepared site.
 * Parameter seconds: The film second the site was prepared at.
 * Parameter through: The last film second a caller reads.
 * Returns: The site to read.
 */
export function humanMaterialContactStill(
  reader: IAutoMovieMotionHumanPropReader,
  site: IHumanMaterialContactSite,
  seconds: number,
  through: number,
): IHumanMaterialContactSite {
  if (reader.restsThrough?.(through) !== true) return site;
  const face: IHumanMaterialContactFace = site.at(seconds);
  return {
    support: site.support,
    at: (time: number): IHumanMaterialContactFace => (time <= through ? face : site.at(time)),
  };
}
