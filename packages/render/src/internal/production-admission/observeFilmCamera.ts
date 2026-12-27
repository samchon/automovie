import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { observePlacedInspectionCamera } from "../camera-inspection/observePlacedInspectionCamera";
import type { ICameraReading } from "./ICameraReading";
import type { IFilmProductionCollisionCache } from "./IFilmProductionCollisionCache";
import type { IInspectionClock } from "./IInspectionClock";

/**
 * Run the camera checks of a sample within the clock of the viewer.
 *
 * Playback leaves out a check that takes too long. Once the scene stands still,
 * one frame runs all of them whatever it takes, and the frames after it keep
 * the result until the scene, the camera or the requirements change.
 *
 * @param stands Whether the scene is where the preceding frame saw it.
 */
export function observeFilmCamera(
  props: AutoMovieRenderInspectionCamera.IObservePlacedProps,
  cache: Pick<IFilmProductionCollisionCache, "camera">,
  clock: IInspectionClock | undefined,
  stands: boolean,
): AutoMovieRenderInspectionCamera.IObservePlacedResult {
  if (clock === undefined || props.targets.length === 0) {
    delete cache.camera;
    return observePlacedInspectionCamera(props);
  }
  if (!stands) {
    delete cache.camera;
    return observePlacedInspectionCamera(props, clock.expired);
  }
  const { scene, camera, mode, width, height, auditRaster } = props.sample;
  const { nearSurface } = props;
  const key: readonly unknown[] = [
    scene, scene.overrideMaterial, camera, mode, width, height, auditRaster?.renderer,
    camera.layers.mask,
    ...camera.matrixWorld.elements,
    ...camera.projectionMatrix.elements,
    nearSurface?.maxCoverage,
    nearSurface && "distance" in nearSurface ? nearSurface.distance : undefined,
    nearSurface && "subjectDistanceRatio" in nearSurface ? nearSurface.subjectDistanceRatio : undefined,
    ...props.targets.flatMap((
      { path, target, maxOcclusionRatio, minScreenHeight, minScreenMargin, targetBounds },
    ) => [
      path, target, maxOcclusionRatio, minScreenHeight, minScreenMargin,
      targetBounds?.min.x, targetBounds?.min.y, targetBounds?.min.z,
      targetBounds?.max.x, targetBounds?.max.y, targetBounds?.max.z,
    ]),
  ];
  const kept: ICameraReading | undefined = cache.camera;
  if (
    kept !== undefined &&
    kept.key.length === key.length &&
    key.every((value, i): boolean => Object.is(value, kept.key[i]))
  )
    return kept.result;
  const result: AutoMovieRenderInspectionCamera.IObservePlacedResult =
    observePlacedInspectionCamera(props);
  cache.camera = { key, result };
  return result;
}
