import type { MpfbModifier } from "../../../photo/fit/MpfbModifier";
import { PHOTO_MPFB_MODIFIERS } from "../../human-photo/PHOTO_MPFB_MODIFIERS";
import type { IPhotoControl } from "./IPhotoControl";
import type { IPhotoFit } from "./IPhotoFit";
import { PHOTO_FIT_VIEWS } from "./PHOTO_FIT_VIEWS";

/**
 * What the published first body document leaves unsaid.
 *
 * It was written before the documents named their controls, views and penalty.
 * Its errors were measured with a penalty of one observation.
 */
export const BODY_FIT_DESCRIPTION: Pick<IPhotoFit, "controls" | "views" | "penalty"> = {
  controls: PHOTO_MPFB_MODIFIERS.map(
    (name: MpfbModifier): IPhotoControl => ({ name, minimum: 0, maximum: 1 }),
  ),
  views: PHOTO_FIT_VIEWS,
  penalty: 1,
};
