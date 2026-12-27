import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IDrawDownsampler } from "./IDrawDownsampler";

/**
 * Release GPU textures, target, shader and idle pack buffers owned by a draw
 * downsampler. A pack buffer still lent to a readback is deleted when that
 * readback returns it.
 */
export function disposeDrawDownsampler(downsampler: IDrawDownsampler): void {
  if (downsampler.disposed) return;
  downsampler.disposed = true;
  const {
    source,
    target,
    deepTarget,
    deepOutTarget,
    geometry,
    material,
    deepGeometry,
    deepMaterial,
    context,
  } = downsampler;
  const packs: WebGLBuffer[] = [
    ...downsampler.packs.splice(0),
    ...(downsampler.deepPacks?.splice(0) ?? []),
  ];
  downsampler.deepReadBuffers?.splice(0);
  downsampler.source = undefined;
  downsampler.target = undefined;
  downsampler.deepTarget = undefined;
  downsampler.deepWidth = 0;
  downsampler.deepHeight = 0;
  downsampler.deepOutTarget = undefined;
  downsampler.deepOutWidth = 0;
  downsampler.deepOutHeight = 0;
  downsampler.geometry = undefined;
  downsampler.material = undefined;
  downsampler.scene = undefined;
  downsampler.camera = undefined;
  downsampler.deepGeometry = undefined;
  downsampler.deepMaterial = undefined;
  downsampler.deepScene = undefined;
  downsampler.deepCamera = undefined;
  downsampler.sourceWidth = 0;
  downsampler.sourceHeight = 0;
  downsampler.targetWidth = 0;
  downsampler.targetHeight = 0;
  downsampler.packBytes = 0;
  downsampler.deepPackBytes = 0;
  downsampler.deepReadLength = 0;
  downsampler.pqCodes = undefined;
  downsampler.srgbPqCodes = undefined;
  downsampler.hlgNeutralCodes = undefined;
  downsampler.srgbHlgNeutralCodes = undefined;
  restoreRenderModeState([
    (): void => source?.dispose(),
    (): void => target?.dispose(),
    (): void => deepTarget?.dispose(),
    (): void => deepOutTarget?.dispose(),
    (): void => geometry?.dispose(),
    (): void => material?.dispose(),
    (): void => deepGeometry?.dispose(),
    (): void => deepMaterial?.dispose(),
    ...packs.map(
      (pack: WebGLBuffer): (() => void) =>
        (): void => context?.deleteBuffer(pack),
    ),
  ]);
}
