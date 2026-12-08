import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IDrawDownsampler } from "./IDrawDownsampler";

/** Release GPU textures, target and shader owned by a draw downsampler. */
export function disposeDrawDownsampler(downsampler: IDrawDownsampler): void {
  if (downsampler.disposed) return;
  downsampler.disposed = true;
  const { source, target, geometry, material } = downsampler;
  downsampler.source = undefined;
  downsampler.target = undefined;
  downsampler.geometry = undefined;
  downsampler.material = undefined;
  downsampler.scene = undefined;
  downsampler.camera = undefined;
  downsampler.sourceWidth = 0;
  downsampler.sourceHeight = 0;
  downsampler.targetWidth = 0;
  downsampler.targetHeight = 0;
  restoreRenderModeState([
    (): void => source?.dispose(),
    (): void => target?.dispose(),
    (): void => geometry?.dispose(),
    (): void => material?.dispose(),
  ]);
}
