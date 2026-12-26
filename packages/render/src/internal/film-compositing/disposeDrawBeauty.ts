import { disposeCartoonStage } from "../cartoon-drawing/disposeCartoonStage";
import { disposeRepeatPool } from "../repeat-batching/disposeRepeatPool";
import { disposeSubsurfaceStage } from "../subsurface-scattering/disposeSubsurfaceStage";
import type { IDrawBeauty } from "./IDrawBeauty";
import { disposeBeautyDisplay } from "./disposeBeautyDisplay";
import { disposeFilmIndirectStage } from "./disposeFilmIndirectStage";
import { disposeFilmResponseStage } from "./disposeFilmResponseStage";
import { disposePanoramaFrame } from "./disposePanoramaFrame";
import { disposeTransitionDisplays } from "./disposeTransitionDisplays";

/** Release every stage and the held layers. */
export function disposeDrawBeauty(beauty: IDrawBeauty): void {
  disposeFilmResponseStage(beauty.response);
  disposeBeautyDisplay(beauty.display);
  disposeFilmIndirectStage(beauty.indirect);
  disposeTransitionDisplays(beauty.displays);
  disposeSubsurfaceStage(beauty.renderer);
  disposeRepeatPool(beauty.renderer);
  disposePanoramaFrame(beauty.renderer);
  disposeCartoonStage(beauty.renderer);
}
