import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { REGIONS as HUMAN_CONTACT_WINDOW_REGIONS } from "../mobility-aids/crutches/human-contact-window/REGIONS";

/**
 * The authored region, or the part's canonical touching surface.
 */
export function humanSupportPatchFrame(
  body: IAutoMovieMotionHumanBody,
  contact: IAutoMovieMotionHumanContactWindow,
): IAutoMovieHumanoidSurfaces.IFrame {
  return body.surfaces.regions[
    contact.region ?? HUMAN_CONTACT_WINDOW_REGIONS[contact.part]
  ];
}
