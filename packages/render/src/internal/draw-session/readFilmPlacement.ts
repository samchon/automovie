import type {
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionView,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";
import type * as THREE from "three";

import { fitCameraAspect } from "../camera-inspection/fitCameraAspect";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { parseInspectionView } from "../inspection-identity/parseInspectionView";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { ILoaded } from "./ILoaded";
import { inspectDrawPlacement } from "./inspectDrawPlacement";
import { preparePlacedScene } from "./preparePlacedScene";

/**
 * Place the second the film picture shows at `seconds`, as every structural
 * pass places it, and read the settled scene through the film camera of a
 * `width` by `height` raster. `read` also receives the shot the picture shows,
 * null for a subject without a sequence.
 *
 * The scene is read before any pass changes its materials; the subject's
 * drawing work runs first, as it does before every picture.
 */
export async function readFilmPlacement<Value>(
  loaded: ILoaded,
  seconds: number,
  width: number,
  height: number,
  read: (camera: THREE.Camera, shot: string | null) => Value,
): Promise<Value> {
  const { scene, renderer, placement }: ILoaded = loaded;
  const request: IAutoMovieInspectionRequest = parseInspectionRequest(
    (): undefined => undefined,
  );
  const view: IAutoMovieInspectionView = parseInspectionView("film");
  fitCameraAspect(scene.camera, width / height);
  let value: { readonly read: Value } | undefined;
  await inspectDrawPlacement(
    placement,
    request,
    seconds,
    (placed: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null): void => {
      preparePlacedScene(scene, renderer, seconds);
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
      updateWorldPlacement(camera);
      value = {
        read: read(
          camera,
          placed === null ? null : `${placed.entry}:${placed.shot}`,
        ),
      };
    },
  );
  if (value === undefined)
    throw new Error(`The subject placed nothing to read at ${seconds} s`);
  return value.read;
}
