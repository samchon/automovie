import type * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { applyStructuralMode } from "../render-modes/applyStructuralMode";
import { applyGraphicsMode } from "../surface-graphics/applyGraphicsMode";

/**
 * The surface graphics, such as the lettering of a sign, as beauty draws them:
 * every other mesh writes depth only, there is no backdrop, and the scene's fog
 * and image lighting stay.
 */
export const GRAPHICS_PASS: IAutoMovieRenderPass = {
  id: "graphics",
  label: "Surface graphics",
  description: "Only the graphics on surfaces, such as lettering, over transparency.",
  parameters: [],
  transparent: true,
  traits: { layers: "blend", response: true },
  apply: (scene: THREE.Scene): IAutoMovieRenderModeHandle =>
    applyStructuralMode(
      scene,
      (): IAutoMovieRenderModeHandle => applyGraphicsMode(scene),
      { atmosphere: true, graphics: true },
    ),
};
