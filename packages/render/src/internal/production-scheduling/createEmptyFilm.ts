import * as THREE from "three";

import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import { VIEWPOINT_MARGIN } from "../camera-inspection/VIEWPOINT_MARGIN";
import { applyViewerSubjectPose } from "../camera-inspection/applyViewerSubjectPose";
import { frameViewerSubject } from "../camera-inspection/frameViewerSubject";
import { sizeFramedBounds } from "../camera-inspection/sizeFramedBounds";
import { measureInspectionBounds } from "../displayed-geometry/measureInspectionBounds";
import { readFilmRaster } from "./readFilmRaster";

/**
 * A film with an empty black scene and a camera at the origin.
 *
 * The first seek that finds something drawn in the scene fits the camera to it
 * from the front. The camera stays there afterwards, so movement stays visible.
 */
export function createEmptyFilm(
  timing: Omit<IAutoMovieRenderFilm, "create">,
): IAutoMovieRenderFilm {
  return {
    ...timing,
    create: async (): Promise<IAutoMovieRenderFilmProduction> => {
      const scene: THREE.Scene = new THREE.Scene();
      scene.background = new THREE.Color(0);
      const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
      const { width, height }: ReturnType<typeof readFilmRaster> =
        readFilmRaster(timing);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      let framed: boolean = false;
      return {
        scene,
        camera,
        seek: (): void => {
          scene.updateMatrixWorld(true);
          if (framed) return;
          const drawn: IAutoMovieRenderViewerSubjectBounds | null =
            measureInspectionBounds(scene);
          const bounds: IAutoMovieRenderViewerSubjectBounds | null =
            drawn && sizeFramedBounds(drawn, camera);
          if (bounds === null) return;
          framed = true;
          applyViewerSubjectPose(
            camera,
            frameViewerSubject(
              bounds,
              {
                id: "front",
                azimuthDeg: 0,
                elevationDeg: 0,
                distanceFactor: VIEWPOINT_MARGIN,
              },
              { fovDeg: camera.fov, aspect: camera.aspect },
              camera.far,
            ),
          );
        },
        dispose: (): void => {
          scene.clear();
        },
      };
    },
  };
}
