import * as THREE from "three";

import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";

/** A film with no scene objects and a neutral background and camera. */
export function createEmptyFilm(
  timing: Omit<IAutoMovieRenderFilm, "create">,
): IAutoMovieRenderFilm {
  return {
    ...timing,
    create: async (): Promise<IAutoMovieRenderFilmProduction> => {
      const scene: THREE.Scene = new THREE.Scene();
      scene.background = new THREE.Color(0x17202c);
      const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
        45,
        (timing.width ?? 1280) / (timing.height ?? 720),
        0.1,
        100,
      );
      camera.position.set(0, 1.5, 5);
      camera.lookAt(0, 1, 0);
      return {
        scene,
        camera,
        seek: (): void => scene.updateMatrixWorld(true),
        dispose: (): void => {
          scene.clear();
        },
      };
    },
  };
}
