import type {
  IAutoMovieExpression,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { statelessMotion } from "../compiler-services/statelessMotion";
import { prepareApplySceneExpression } from "./prepareApplySceneExpression";

/**
 * Apply a sampled automovie expression to a viewer model.
 *
 * VRM-style expression targets receive preset and ARKit names directly.
 * Imported meshes with `morphTargetDictionary` receive exact or
 * case-insensitive matching names; generated primitive models simply no-op.
 * Skinned meshes then start a new pose revision, because morphs precede
 * skinning and move their bounds.
 *
 * Optional dialogue viseme weights layer over the authored expression. As far as
 * they speak, the voice takes `jawOpen` and the channels of the joints that
 * visemes move, so a held viseme alone sets the jaw and the tongue. Every other
 * channel keeps its authored weight.
 *
 * A model that carries `viseme_<name>` targets (`visemeTargets`) takes its
 * visemes' own shapes: each viseme weighs its target, 0 outside a line. On any
 * other model each MPEG-4 viseme maps onto one of the five mouth presets, whose
 * ARKit channels are summed by weight and added to the authored ones, so
 * `{ aa: 0.5, O: 0.5 }` opens `jawOpen` to 0.5 × 1 + 0.5 × 0.6 = 0.8.
 */
export function applySceneExpression(
  target: IAutoMovieRenderModelObject,
  expression: IAutoMovieExpression | null,
  visemes?: IAutoMovieHumanVisemeWeights,
  voiceEffort?: number,
): void {
  prepareApplySceneExpression(statelessMotion().author, target)(
    expression,
    visemes,
    voiceEffort,
  );
}
