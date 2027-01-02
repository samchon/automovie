import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

import { type ISceneRecipe, START } from "../catalog/stage";
import { collectMotion, type Take } from "./collectMotion";
import { declare } from "./declare";
import type { IPreparedMotion } from "./IPreparedMotion";
import { motionChecks } from "./motionChecks";

/** Read the played motion and its checks before asking for any drawings. */
export function compileMotion(
  compiler: AutoMovieCompiler, staging: IAutoMovieStaging, take: Take,
  counts?: Parameters<typeof motionChecks>[1],
  clockOrigin?: string,
): Pick<IPreparedMotion, "motion" | "checks"> | null {
  const compiled = take(compiler.staging.compile({ staging }));
  if (compiled === null) return null;
  return {
    motion: AutoMovieKinematicsMotionPlaying.whole(compiled),
    checks: motionChecks(compiled.report, counts, clockOrigin),
  };
}

/**
 * Compile one example into what a browser draws.
 *
 * @param id Its name.
 * @param recipe The scene.
 * @returns All findings and the playable example, or `null` when nothing plays.
 */
export function prepareMotion(id: string, recipe: ISceneRecipe): ReturnType<typeof collectMotion<IPreparedMotion | null>> & {
  /** Build evidence, kept separate from the browser's unresolved witnesses. */
  readonly checkCounts: { readonly passed: number; readonly failed: number; readonly unverified: number };
} {
  const checkCounts = { passed: 0, failed: 0, unverified: 0 };
  const compiler = new AutoMovieCompiler();
  try {
    const result = collectMotion((take, findings): IPreparedMotion | null => {
      const { declarations, staging } = declare(id, recipe);
      take(compiler.replace(declarations));
      const compiled = compileMotion(compiler, staging, take, checkCounts, START.id);
      if (compiled === null) return null;
      const drawings = new Map<string, IPreparedMotion.IDrawing>();
      for (const { id } of recipe.actors) {
        const model = take(compiler.model.product({ target: "human", id }, { type: "polygon" }));
        if (model !== null) drawings.set(id, { model });
      }
      for (const { model: { id, type } } of recipe.props ?? []) {
        const source = type === "part-model" ? { target: "part-model" as const, id } : id;
        const model = take(compiler.model.product(source, { type: "scene" }));
        const joints = take(compiler.model.product(source, { type: "joints" }));
        if (model !== null && joints !== null) drawings.set(id, { model, joints });
      }
      return { ...compiled, drawings, camera: recipe.camera, findings };
    });
    return { ...result, checkCounts };
  } finally {
    compiler.close();
  }
}
