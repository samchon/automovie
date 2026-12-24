import type { IBeautyDisplay } from "./IBeautyDisplay";
import { releaseBeautyDisplayTarget } from "./releaseBeautyDisplayTarget";

/** Release the display's frame, program and quad. */
export function disposeBeautyDisplay(display: IBeautyDisplay): void {
  releaseBeautyDisplayTarget(display);
  display.quad.material.dispose();
  display.quad.geometry.dispose();
}
