import type {
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionView,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";
import * as THREE from "three";

import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { parseInspectionView } from "../inspection-identity/parseInspectionView";
import type { IFlowFrame } from "../optical-flow/IFlowFrame";
import type { ISnapshotFlowSurfacesResult } from "../optical-flow/ISnapshotFlowSurfacesResult";
import { drawFlowDepth } from "../optical-flow/drawFlowDepth";
import { prepareFlowFrame } from "../optical-flow/prepareFlowFrame";
import { snapshotFlowSurfaces } from "../optical-flow/snapshotFlowSurfaces";
import { hideSurfaceGraphic } from "../surface-graphics/hideSurfaceGraphic";
import type { IDrawFlow } from "./IDrawFlow";
import type { ILoaded } from "./ILoaded";
import { inspectDrawPlacement } from "./inspectDrawPlacement";

/**
 * Place the second the film picture shows at `seconds`, as every structural
 * pass places it, and read what each pixel of the film camera's raster shows
 * for forward flow: the CPU-readable surfaces in clip space and the depth the
 * GPU draws, with every pixel resolved by `prepareFlowFrame`.
 *
 * The scene is read once settled and before any pass changes its materials;
 * the subject's `beforeDraw` runs first, as it does before every picture.
 * Surface graphics are left out, as the depth pass leaves them out.
 */
export async function readDrawFlowFrame(
  loaded: ILoaded,
  flow: IDrawFlow,
  seconds: number,
  width: number,
  height: number,
): Promise<IFlowFrame> {
  const { scene, renderer, placement }: ILoaded = loaded;
  const request: IAutoMovieInspectionRequest = parseInspectionRequest(
    (): undefined => undefined,
  );
  const view: IAutoMovieInspectionView = parseInspectionView("film");
  if (scene.camera.aspect !== width / height) {
    scene.camera.aspect = width / height;
    scene.camera.updateProjectionMatrix();
  }
  let read: IFlowFrame | undefined;
  await inspectDrawPlacement(
    placement,
    request,
    seconds,
    (placed: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null): void => {
      scene.beforeDraw?.(renderer, seconds);
      const camera: THREE.Camera = loaded.resolveView({
        view,
        text: "film",
        bounds: null,
        camera: scene.camera,
        ...(scene.views === undefined ? {} : { views: scene.views }),
        seconds,
        width,
        height,
      }).camera;
      scene.scene.updateMatrixWorld();
      camera.updateMatrixWorld();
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
      read = prepareFlowFrame({
        width,
        height,
        shot: placed === null ? null : `${placed.entry}:${placed.shot}`,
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
  if (read === undefined)
    throw new Error(`The subject placed nothing to read at ${seconds} s`);
  return read;
}
