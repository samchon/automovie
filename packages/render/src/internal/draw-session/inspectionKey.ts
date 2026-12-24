import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { readCameraLens } from "../camera-inspection/readCameraLens";
import type { IReuseDrawInspection } from "./IReuseDrawInspection";
import type { IStoredDrawInspection } from "./IStoredDrawInspection";
import { readLayerTime } from "./readLayerTime";

/** Read the delivery state before the observer can make temporary placements. */
export function inspectionKey(
  subject: IAutoMovieRenderDrawScene,
  seconds: number,
  mode: IAutoMovieRenderDrawScene.IPlacedSample["mode"],
  raster: IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"],
  byShot: boolean,
  placed: IReuseDrawInspection["placed"],
  witnessWindow?: IAutoMovieRenderDrawScene.IPlacedSample["witnessWindow"],
  collisions?: IAutoMovieRenderDrawScene.IPlacedSample["collisions"],
): IStoredDrawInspection["key"] {
  const { scene, camera, cut, production, trailDiscontinuities } = subject;
  const lens: AutoMovieRenderInspectionCamera.ILens = readCameraLens(camera);
  let local: number | undefined;
  if (placed !== null && production !== undefined) {
    const entryId = production.playId(placed.entry);
    if (entryId === undefined)
      throw new Error("No shot at sequence entry " + placed.entry);
    local = readLayerTime(production, entryId, seconds);
  }
  return [
    scene,
    camera,
    cut,
    production,
    trailDiscontinuities,
    subject.inspectPlaced,
    subject.place,
    raster?.renderer,
    raster?.factor,
    seconds,
    witnessWindow?.start,
    witnessWindow?.end,
    mode,
    collisions,
    subject.width,
    subject.height,
    subject.fps,
    subject.durationSeconds,
    byShot,
    placed?.entry,
    placed?.shot,
    local,
    lens.near,
    lens.far,
    camera.layers.mask,
    scene.layers.mask,
    ...camera.matrixWorld.elements,
    ...camera.projectionMatrix.elements,
  ];
}
