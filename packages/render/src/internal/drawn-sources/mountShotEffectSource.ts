import type { IAutoMovieRenderDrawnSource } from "../../film/IAutoMovieRenderDrawnSource";
import type { IAutoMovieRenderShotEffects } from "../../film/IAutoMovieRenderShotEffects";
import { liveLayer } from "../draw-session/liveLayer";
import type { ISceneShotEffects } from "../shot-effects/ISceneShotEffects";
import { buildSceneShotEffects } from "../shot-effects/buildSceneShotEffects";

/**
 * Draw the effects of the shot that is placed. A film second shows the play on
 * screen at its shot second, and without an edit every shot at the film second.
 */
export function mountShotEffectSource(
  { scene, camera, production }: IAutoMovieRenderDrawnSource.IStage,
  shots: Readonly<Record<string, IAutoMovieRenderShotEffects>>,
): IAutoMovieRenderDrawnSource.IMounted {
  const effects: ISceneShotEffects = buildSceneShotEffects(scene, shots);
  function shown(
    { seconds, shot }: IAutoMovieRenderDrawnSource.IPlacement,
  ): readonly IAutoMovieRenderDrawnSource.IShot[] {
    if (shot !== undefined) return [shot];
    if (production === undefined)
      return Object.keys(shots).map((id) => ({ shot: id, time: seconds }));
    const layer: ReturnType<typeof liveLayer> = liveLayer(production, seconds);
    return layer === null
      ? []
      : [{ shot: layer.view.shotId, time: layer.view.shotSecond }];
  }
  return {
    update: (placed): void => effects.update(camera, shown(placed)),
    dispose: effects.dispose,
  };
}
