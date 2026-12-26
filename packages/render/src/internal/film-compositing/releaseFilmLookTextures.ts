import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IFilmResponseStage } from "./IFilmResponseStage";

/** Release the textures of the look the stage holds, if it holds one. */
export function releaseFilmLookTextures(stage: IFilmResponseStage): void {
  const { look } = stage;
  if (look === null) return;
  stage.look = null;
  restoreRenderModeState([
    () => look.curves?.dispose(),
    () => look.lattice?.dispose(),
  ]);
}
