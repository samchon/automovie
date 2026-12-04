import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraView,
} from "@automovie/interface";

import { AutoMovieRecoveryCameraMap } from "../AutoMovieRecoveryCameraMap";

/*
 * Admit shared scene assertions and the ordered resident view set. Apply both
 * pixel bounds before any chart is built, and build exactly one chart per
 * admitted source. The caller owns schema, view count and work policy admission.
 */
export function prepareRecoveryCameraViewSet(
  input: Pick<
    IAutoMovieRecoveryCameraPairInput,
    "objectId" | "rigidity" | "cohort" | "views"
  >,
  maximumPixels: number,
  maximumSeedPixels: number,
): prepareRecoveryCameraViewSet.IViewSet {
  if (!input.objectId.trim())
    throw new Error("camera-admission: a scene identity is required");

  const ids: Set<string> = new Set();
  let pixels: number = 0;
  for (const [index, view] of input.views.entries()) {
    if (!validView(view) || ids.has(view.id))
      throw new Error(
        `camera-admission: view ${index} requires a unique ID, matching RGB8 bytes and a positive calibration`,
      );
    ids.add(view.id);
    pixels += view.width * view.height;
    if (index === 1 && pixels > maximumSeedPixels)
      throw new Error(
        "camera-admission: seed pixels exceed the seed pixel budget",
      );
    if (pixels > maximumPixels)
      throw new Error(
        "camera-admission: aggregate pixels exceed the pixel budget",
      );
  }
  return {
    charts: input.views.map(AutoMovieRecoveryCameraMap.createCameraChart),
    pixels,
  };
}

/** Named shapes and data of `prepareRecoveryCameraViewSet`. */
export namespace prepareRecoveryCameraViewSet {
  export interface IViewSet {
    charts: IAutoMovieRecoveryCameraChartCreation.IResult[];
    pixels: number;
  }
}

function validView(view: IAutoMovieRecoveryCameraView): boolean {
  return (
    view.id.trim() !== "" &&
    view.pixelProvenance.trim() !== "" &&
    view.width >= 1 &&
    view.height >= 1 &&
    view.rgb8.length === 3 * view.width * view.height &&
    view.camera.focalPx[0] > 0 &&
    view.camera.focalPx[1] > 0 &&
    (view.camera.uncertaintyPx === null || view.camera.uncertaintyPx >= 0)
  );
}
