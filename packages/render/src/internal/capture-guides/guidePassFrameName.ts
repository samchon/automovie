import type { AutoMovieGuidePass } from "@automovie/interface";
import { passExtension } from "./passExtension";
import { frameName } from "./frameName";

/** Name a frame for a guide pass, keeping beauty untagged. */
export function guidePassFrameName(
  index: number,
  pass: AutoMovieGuidePass,
  ext: string = "png",
  pad: number = 5,
): string {
  return frameName(index, passExtension(pass, ext), pad);
}
