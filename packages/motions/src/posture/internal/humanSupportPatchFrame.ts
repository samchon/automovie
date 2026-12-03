import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { HumanContactWindow } from "../../law/internal/HumanContactWindow";

/*
 * The authored region, or the part's canonical touching surface.
 */
export function humanSupportPatchFrame(
  body: IAutoMovieMotionHumanBody,
  contact: IAutoMovieMotionHumanContactWindow,
): IAutoMovieHumanoidSurfaces.IFrame {
  return body.surfaces.regions[
    contact.region ?? HumanContactWindow.REGIONS[contact.part]
  ];
}
