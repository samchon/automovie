import * as THREE from "three";

import type { AutoMovieRenderFilmResponseStage } from "../../scene/AutoMovieRenderFilmResponseStage";
import { accumulateFilmResponseSample } from "./accumulateFilmResponseSample";
import { createFilmIndirectStage } from "./createFilmIndirectStage";
import { createFilmResponseStage } from "./createFilmResponseStage";
import { createTransitionDisplays } from "./createTransitionDisplays";
import type { IDrawBeauty } from "./IDrawBeauty";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { ITransitionDisplays } from "./ITransitionDisplays";

/**
 * Open the draw page's film picture on its renderer; every stage allocates
 * nothing on the GPU for a subject that never asks for it.
 */
export function createDrawBeauty(renderer: THREE.WebGLRenderer): IDrawBeauty {
  const response: IFilmResponseStage = createFilmResponseStage();
  const indirect: IFilmIndirectStage = createFilmIndirectStage();
  const lens: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  const displays: ITransitionDisplays = createTransitionDisplays();
  return {
    renderer,
    response,
    indirect,
    lens,
    displays,
    accumulation: {
      accumulate: (
        props: Parameters<AutoMovieRenderFilmResponseStage["accumulate"]>[0],
      ): void => accumulateFilmResponseSample(response, props),
    },
  };
}
