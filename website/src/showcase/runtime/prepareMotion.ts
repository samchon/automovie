import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

import type { ISceneRecipe } from "../catalog/stage";
import { collectMotion } from "./collectMotion";
import { declare } from "./declare";
import type { IPreparedMotion } from "./IPreparedMotion";

/**
 * Compile one example into what a browser draws.
 *
 * @param id Its name.
 * @param recipe The scene.
 * @returns All findings and the playable example, or `null` when nothing plays.
 */
export function prepareMotion(id: string, recipe: ISceneRecipe): ReturnType<typeof collectMotion<IPreparedMotion | null>> {
  const compiler = new AutoMovieCompiler();
  try {
    return collectMotion((take): IPreparedMotion | null => {
      const { declarations, staging } = declare(id, recipe);
      take(compiler.replace(declarations));
      const compiled = take(compiler.staging.compile({ staging }));
      if (compiled === null) return null;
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
      return { motion, drawings, camera: recipe.camera };
    });
  } finally {
    compiler.close();
  }
}
