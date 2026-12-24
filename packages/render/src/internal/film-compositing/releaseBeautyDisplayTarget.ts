import type { IBeautyDisplay } from "./IBeautyDisplay";

/** Release the display's frame and its depth, leaving the program for the next. */
export function releaseBeautyDisplayTarget(display: IBeautyDisplay): void {
  display.target?.depthTexture?.dispose();
  display.target?.dispose();
  display.target = null;
}
