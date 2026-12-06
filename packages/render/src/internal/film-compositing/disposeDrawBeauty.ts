import { disposeFilmIndirectStage } from "./disposeFilmIndirectStage";
import { disposeFilmResponseStage } from "./disposeFilmResponseStage";
import { disposeTransitionDisplays } from "./disposeTransitionDisplays";
import type { IDrawBeauty } from "./IDrawBeauty";

/** Release every stage and the held layers. */
export function disposeDrawBeauty(beauty: IDrawBeauty): void {
  disposeFilmResponseStage(beauty.response);
  disposeFilmIndirectStage(beauty.indirect);
  disposeTransitionDisplays(beauty.displays);
}
