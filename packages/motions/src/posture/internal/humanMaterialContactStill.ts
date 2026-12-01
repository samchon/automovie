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
 * Returns: The stage of the film second the site was prepared at and the last
 * film second a caller reads, giving the site to read.
 */
export function prepareHumanMaterialContactStill(
  reader: IAutoMovieMotionHumanPropReader,
  site: IHumanMaterialContactSite,
): (start: number, end: number) => IHumanMaterialContactSite {
  return (start: number, end: number): IHumanMaterialContactSite => {
    if (reader.restsThrough?.(end) !== true) return site;
    const face: IHumanMaterialContactFace = site.at(start);
    return {
      support: site.support,
      at: (t: number): IHumanMaterialContactFace =>
        t < end ? face : site.at(t),
    };
  };
}
