import type { IAutoMovieRenderScenePassRenderer } from "../../scene/viewer/IAutoMovieRenderScenePassRenderer";
import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IFilmResponseStage } from "./IFilmResponseStage";

/**
 * The stage a renderer's scene passes draw haze through, opened by the first
 * scene that has some.
 */
export const SCENE_PASS_STAGES: ISymbolSlot<
  IAutoMovieRenderScenePassRenderer,
  IFilmResponseStage
> = createSymbolSlot("automovieScenePassStages");
