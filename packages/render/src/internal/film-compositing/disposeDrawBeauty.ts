import { disposeCartoonStage } from "../cartoon-drawing/disposeCartoonStage";
import { disposeSubsurfaceStage } from "../subsurface-scattering/disposeSubsurfaceStage";
import type { IDrawBeauty } from "./IDrawBeauty";
import { disposeBeautyDisplay } from "./disposeBeautyDisplay";
import { disposeFilmIndirectStage } from "./disposeFilmIndirectStage";
import { disposeFilmResponseStage } from "./disposeFilmResponseStage";
import { disposeTransitionDisplays } from "./disposeTransitionDisplays";

/** Release every stage and the held layers. */
export function disposeDrawBeauty(beauty: IDrawBeauty): void {
  disposeFilmResponseStage(beauty.response);
  disposeBeautyDisplay(beauty.display);
  disposeFilmIndirectStage(beauty.indirect);
  disposeTransitionDisplays(beauty.displays);
  disposeSubsurfaceStage(beauty.renderer);
  disposeCartoonStage(beauty.renderer);
}
