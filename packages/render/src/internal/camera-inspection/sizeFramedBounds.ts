import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { readCameraLens } from "./readCameraLens";

/**
 * Give a box without size, such as a node that holds no geometry, a
 * neighbourhood: the cube half as wide as the delivery camera's picture is high
 * at that point. A box with a size is returned as it is.
 *
 * @returns Null for a point at the delivery camera's own eye.
 */
export function sizeFramedBounds(
  bounds: IAutoMovieRenderViewerSubjectBounds,
  camera: THREE.Camera,
): IAutoMovieRenderViewerSubjectBounds | null {
  const { min, max }: IAutoMovieRenderViewerSubjectBounds = bounds;
  if (min.x !== max.x || min.y !== max.y || min.z !== max.z) return bounds;
  updateWorldPlacement(camera);
  const eye: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    camera.matrixWorld,
  );
  const lens: AutoMovieRenderInspectionCamera.ILens = readCameraLens(camera);
  const half: number =
    lens.type === "orthographic"
      ? lens.height / 4
      : (AutoMovieGeometryMath.hypot(min.x - eye.x, min.y - eye.y, min.z - eye.z) *
          AutoMovieGeometryMath.tan(THREE.MathUtils.degToRad(lens.fovDeg) / 2)) /
        2;
  if (half === 0) return null;
  const corner = (side: number): IAutoMovieVector3 => ({
    x: min.x + side * half,
    y: min.y + side * half,
    z: min.z + side * half,
  });
  return { min: corner(-1), max: corner(1) };
}
