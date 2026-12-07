import type { ITransitionDisplays } from "./ITransitionDisplays";
import { disposeDisplayCompositor } from "./disposeDisplayCompositor";

/** Release the copies, the replay program and both compositors. */
export function disposeTransitionDisplays(displays: ITransitionDisplays): void {
  for (const copy of displays.copies) copy?.dispose();
  displays.copies.length = 0;
  displays.material.dispose();
  displays.quad.geometry.dispose();
  disposeDisplayCompositor(displays.fade);
  disposeDisplayCompositor(displays.dissolve);
}
