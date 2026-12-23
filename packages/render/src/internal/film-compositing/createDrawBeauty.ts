import * as THREE from "three";

import type { IBeautyDisplay } from "./IBeautyDisplay";
import type { IDrawBeauty } from "./IDrawBeauty";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { ITransitionDisplays } from "./ITransitionDisplays";
import { accumulateFilmResponseSample } from "./accumulateFilmResponseSample";
import { createBeautyDisplay } from "./createBeautyDisplay";
import { createFilmIndirectStage } from "./createFilmIndirectStage";
import { createFilmResponseStage } from "./createFilmResponseStage";
import { createTransitionDisplays } from "./createTransitionDisplays";

/**
 * Open the draw page's film picture on its renderer; every stage allocates
 * nothing on the GPU for a subject that never asks for it.
 */
export function createDrawBeauty(renderer: THREE.WebGLRenderer): IDrawBeauty {
  const response: IFilmResponseStage = createFilmResponseStage();
  const display: IBeautyDisplay = createBeautyDisplay();
  const indirect: IFilmIndirectStage = createFilmIndirectStage();
  const lens: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  const displays: ITransitionDisplays = createTransitionDisplays();
  return {
    renderer,
    response,
    display,
    indirect,
    lens,
    displays,
    accumulation: {
      accumulate: (
        props: Parameters<IDrawBeauty["accumulation"]["accumulate"]>[0],
      ): void => accumulateFilmResponseSample(response, props),
    },
  };
}
