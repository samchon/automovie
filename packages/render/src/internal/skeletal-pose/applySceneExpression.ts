import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieExpression,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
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
 * Optional dialogue viseme weights layer over the authored expression: each
 * MPEG-4 viseme maps onto one of the five mouth presets, and the presets'
 * ARKit channels are summed by weight, so `{ aa: 0.5, O: 0.5 }` opens
 * `jawOpen` to 0.5 × 1 + 0.5 × 0.6 = 0.8. The mouth layer's channels replace
 * the authored values of the same channels.
 *
 * A model that carries `viseme_<name>` targets (`visemeTargets`) takes its
 * visemes' own shapes instead: each viseme weighs its target, 0 outside a
 * line, and the channels of the joints its visemes own yield by the speaking
 * share, so a held viseme alone sets the jaw and the tongue.
 * Every other channel keeps its authored weight.
 */
export function applySceneExpression(
  target: IAutoMovieRenderModelObject,
  expression: IAutoMovieExpression | null,
  visemes?: IAutoMovieHumanVisemeWeights,
): void {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    prepareApplySceneExpression(compiler.motion, target)(expression, visemes);
  } finally {
    compiler.close();
  }
}
