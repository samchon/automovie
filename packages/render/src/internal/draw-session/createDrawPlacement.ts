import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderSectionRenderer } from "../../scene/inspection/IAutoMovieRenderSectionRenderer";
import type { IDrawPlacement } from "./IDrawPlacement";
import { countDrawSeeks } from "./countDrawSeeks";
import { preparePlayedTrails } from "./preparePlayedTrails";

/**
 * Open the placement of a draw page's subject, with no inspection applied and no
 * framing measured.
 *
 * With `reusesPlacement`, the placement's `scene` counts every placement the
 * subject performs, and every reader must place through that `scene`: a pass
 * at the second and shot already placed then keeps the standing placement
 * when nothing has moved the subject since.
 *
 * @param name The subject's name.
 * @param scene The created subject.
 * @param renderer The renderer the inspection measures with.
 * @param reusesPlacement Whether same-second passes may keep the placement.
 * @returns The open placement.
 */
export function createDrawPlacement(
  name: string,
  scene: IAutoMovieRenderDrawScene,
  renderer: IAutoMovieRenderSectionRenderer,
  reusesPlacement: boolean = false,
): IDrawPlacement {
  const placed: IAutoMovieRenderDrawScene = reusesPlacement
    ? countDrawSeeks(scene, (): void => {
        ++placement.seeks;
      })
    : scene;
  const placement: IDrawPlacement = {
    name,
    scene: placed,
    renderer,
    applied: null,
    framings: new Map(),
    trails: preparePlayedTrails(name, placed),
    reusesPlacement,
    seeks: 0,
    settled: null,
  };
  return placement;
}
