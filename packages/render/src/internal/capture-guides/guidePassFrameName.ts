import type { AutoMovieGuidePass } from "@automovie/interface";

import { frameName } from "./frameName";
import { passExtension } from "./passExtension";

/** Name a frame for a guide pass, keeping beauty untagged. */
export function guidePassFrameName(
  index: number,
  pass: AutoMovieGuidePass,
  ext: string = "png",
  pad: number = 5,
): string {
  return frameName(index, passExtension(pass, ext), pad);
}
