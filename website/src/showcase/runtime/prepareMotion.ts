import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieErrorBase, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

import type { ISceneRecipe } from "../catalog/stage";
import { declare } from "./declare";
import type { IPreparedMotion } from "./IPreparedMotion";

/**
 * Compile one example into what a browser draws.
 *
 * @param id Its name.
 * @param recipe The scene.
 * @returns The example with the errors of its compilation, or `null` in its place when nothing plays.
 */
export function prepareMotion(id: string, recipe: ISceneRecipe): {
  readonly value: IPreparedMotion | null;
  readonly errors: readonly IAutoMovieErrorBase[];
} {
  const errors: IAutoMovieErrorBase[] = [];
  function take<T, F>(result: IAutoMovieResult<T, IAutoMovieErrorBase, F>): T | F {
    if (!result.success) errors.push(...result.errors);
    return result.value;
  }
  const compiler = new AutoMovieCompiler();
  try {
    const { declarations, staging } = declare(id, recipe);
    take(compiler.replace(declarations));
    const compiled = take(compiler.staging.compile({ staging }));
    if (compiled === null) return { value: null, errors };
    const drawings = new Map<string, IPreparedMotion.IDrawing>();
    for (const { id } of recipe.actors) {
      const bones = take(compiler.model.product({ target: "human", id }, { type: "polygonBind" }));
      const humanoid = take(compiler.model.product({ target: "human", id }, { type: "humanoid" }));
      if (bones !== null && humanoid !== null) drawings.set(id, { type: "polygon", bones, humanoid });
    }
    for (const { model: { id } } of recipe.props ?? []) {
      const model = take(compiler.model.product(id, { type: "scene" }));
      const joints = take(compiler.model.product(id, { type: "joints" }));
      if (model !== null && joints !== null) drawings.set(id, { type: "model", model, joints });
    }
    const motion = AutoMovieKinematicsMotionPlaying.whole(compiled);
    return { value: { motion, drawings, camera: recipe.camera }, errors };
  } finally {
    compiler.close();
  }
}
