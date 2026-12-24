import type { IAutoMovieRecoveryError } from "@automovie/interface";

import type { IPhotoImage } from "../../photo/IPhotoImage";
import type { IPhotoNeutralViews } from "../../photo/IPhotoNeutralViews";
import type { IPhotoObservation } from "../../photo/IPhotoObservation";
import type { IPhotoPortrait } from "../../photo/IPhotoPortrait";
import type { IPhotoRegion } from "../../photo/runtime";
import { refuseRecoveryHumanPhoto } from "./refuseRecoveryHumanPhoto";
import { seesPhotoFace } from "./seesPhotoFace";

export function admitPhotoPortraits(
  views: readonly (IPhotoImage | IPhotoObservation)[],
  portrait: IPhotoPortrait | undefined,
  errors: IAutoMovieRecoveryError.IAdmission[],
): Map<number, IPhotoRegion> {
  const crops: Map<number, IPhotoRegion> = new Map();
  function select(
    { index, region }: IPhotoNeutralViews.IView,
    path: string,
  ): void {
    if (
      !Number.isInteger(index) ||
      !seesPhotoFace(views[index]?.type) ||
      crops.has(index)
    )
      errors.push(refuseRecoveryHumanPhoto(
        path + ".index", index, "a distinct view of the face", "Select a different photo that shows the face.",
      ));
    const { left, top, width, height } = region;
    if (![left, top, width, height].every((n: number): boolean => Number.isInteger(n) && n >= 0 && n <= 0xffffffff) ||
        width === 0 || height === 0)
      errors.push(refuseRecoveryHumanPhoto(
        path + ".region", region, "a positive crop in whole pixels",
        "Supply nonnegative coordinates and positive dimensions within the oriented photo.",
      ));
    crops.set(index, region);
  }
  if (portrait) select(portrait, "$input.portrait");
  if (portrait?.neutral) {
    const { tolerance, views: extra } = portrait.neutral;
    if (tolerance < 0)
      errors.push(refuseRecoveryHumanPhoto(
        "$input.portrait.neutral.tolerance", tolerance, "a finite nonnegative spread", "Supply millimetres.",
      ));
    if (!extra.length)
      errors.push(refuseRecoveryHumanPhoto(
        "$input.portrait.neutral.views", 0, "an additional view", "Supply another portrait or omit neutral.",
      ));
    for (const [i, view] of extra.entries())
      select(view, `$input.portrait.neutral.views[${i}]`);
  }
  return crops;
}
