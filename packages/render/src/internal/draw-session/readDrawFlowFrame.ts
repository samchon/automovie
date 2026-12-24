import * as THREE from "three";

import type { IFlowFrame } from "../optical-flow/IFlowFrame";
import type { ISnapshotFlowSurfacesResult } from "../optical-flow/ISnapshotFlowSurfacesResult";
import { drawFlowDepth } from "../optical-flow/drawFlowDepth";
import { prepareFlowFrame } from "../optical-flow/prepareFlowFrame";
import { snapshotFlowSurfaces } from "../optical-flow/snapshotFlowSurfaces";
import { hideSurfaceGraphic } from "../surface-graphics/hideSurfaceGraphic";
import type { IDrawFlow } from "./IDrawFlow";
import type { ILoaded } from "./ILoaded";
import { readFilmPlacement } from "./readFilmPlacement";

/**
 * Read what each pixel of the film camera's raster shows at `seconds` for
 * forward flow: the CPU-readable surfaces in clip space and the depth the GPU
 * draws, with every pixel resolved by `prepareFlowFrame`.
 *
 * Surface graphics are left out, as the depth pass leaves them out.
 */
export async function readDrawFlowFrame(
  loaded: ILoaded,
  flow: IDrawFlow,
  seconds: number,
  width: number,
  height: number,
): Promise<IFlowFrame> {
  const { scene, renderer }: ILoaded = loaded;
  return readFilmPlacement(
    loaded,
    seconds,
    width,
    height,
    (camera: THREE.Camera, shot: string | null): IFlowFrame => {
      const restoreGraphics: () => void = hideSurfaceGraphic(scene.scene);
      let surfaces: ISnapshotFlowSurfacesResult;
      try {
        surfaces = snapshotFlowSurfaces(scene.scene, camera);
      } finally {
        restoreGraphics();
      }
      const inverse: Float32Array = drawFlowDepth(
        flow,
        renderer,
        scene.scene,
        camera,
        surfaces.unreadable,
        width,
        height,
      );
      return prepareFlowFrame({
        width,
        height,
        shot,
        floor:
          camera.coordinateSystem === THREE.WebGLCoordinateSystem &&
          !camera.reversedDepth
            ? -1
            : 0,
        surfaces: surfaces.surfaces,
        inverse,
      });
    },
  );
}
