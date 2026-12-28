import type * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IDrawBeauty } from "./IDrawBeauty";
import { bindDrawBeauty } from "./bindDrawBeauty";
import { createDrawBeauty } from "./createDrawBeauty";
import { createTransitionDisplays } from "./createTransitionDisplays";
import { disposeDrawBeauty } from "./disposeDrawBeauty";

/**
 * Open the stages that the pictures of one renderer share, each of which holds
 * the layers of a transition in displays of its own.
 */
export function openFilmStages(
  renderer: THREE.WebGLRenderer,
): AutoMovieRenderDrawFilm.IStages {
  const beauty: IDrawBeauty = createDrawBeauty(renderer);
  return {
    open: (): AutoMovieRenderDrawFilm.IHeldBeauty =>
      bindDrawBeauty({ ...beauty, displays: createTransitionDisplays() }),
    dispose: (): void => disposeDrawBeauty(beauty),
  };
}
