import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderSelectPlacedChecksProps } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksProps";

/** Support and grip declarations available to the collision subdivision reader. */
export const PLACED_CONTACT_ROLES: WeakMap<
  readonly IAutoMovieRenderObservePlacedSceneCheck[],
  Pick<IAutoMovieRenderSelectPlacedChecksProps, "scene" | "supports" | "grips">
> = new WeakMap();
