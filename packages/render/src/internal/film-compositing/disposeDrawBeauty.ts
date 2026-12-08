import type { IDrawBeauty } from "./IDrawBeauty";
import { disposeFilmIndirectStage } from "./disposeFilmIndirectStage";
import { disposeFilmResponseStage } from "./disposeFilmResponseStage";
import { disposeTransitionDisplays } from "./disposeTransitionDisplays";

/** Release every stage and the held layers. */
export function disposeDrawBeauty(beauty: IDrawBeauty): void {
  disposeFilmResponseStage(beauty.response);
  disposeFilmIndirectStage(beauty.indirect);
  disposeTransitionDisplays(beauty.displays);
}
