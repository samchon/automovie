import type {
  IAutoMovieDrawResult,
  IAutoMovieSemanticMaskBinding,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { applyMaskMode } from "../render-modes/applyMaskMode";
import { applySemanticMaskMode } from "../render-modes/applySemanticMaskMode";
import { applyStructuralMode } from "../render-modes/applyStructuralMode";
import { listSceneMaskColors } from "../semantic-mask/listSceneMaskColors";
import { readSceneSemanticMask } from "../semantic-mask/readSceneSemanticMask";

/**
 * One flat colour for each object.
 *
 * A scene handed its palette by `AutoMovieRenderSemanticMask.attach` is painted
 * by it, so a colour is the one that entity's own semantic id earned and
 * survives a rebuild in another order. A scene handed none gives each top-level
 * child a colour that follows from its own id or name, listed in the
 * report.
 */
export const MASK_PASS: IAutoMovieRenderPass = {
  id: "mask",
  label: "Object mask",
  description: "One flat colour for each object, on black.",
  parameters: [],
  apply: (scene: THREE.Scene): IAutoMovieRenderModeHandle => {
    const semantic: IAutoMovieSemanticMaskBinding | null =
      readSceneSemanticMask(scene);
    // The semantic installer already owns the scene state it suspends.
    return semantic !== null
      ? applySemanticMaskMode(scene, semantic)
      : applyStructuralMode(
          scene,
          (): IAutoMovieRenderModeHandle => applyMaskMode(scene),
          { graphics: true },
        );
  },
  report: (
    scene: THREE.Scene,
  ): Pick<IAutoMovieDrawResult, "semanticMask" | "maskColors"> => {
    const semantic: IAutoMovieSemanticMaskBinding | null =
      readSceneSemanticMask(scene);
    return semantic === null
      ? { semanticMask: null, maskColors: listSceneMaskColors(scene) }
      : { semanticMask: semantic.mask };
  },
};
