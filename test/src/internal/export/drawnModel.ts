import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import assert from "node:assert/strict";

/** Give what draws a declared model: its scene form, and the joints that carry its parts. */
export function drawnModel(
  compiler: AutoMovieCompiler,
  declaration: IAutoMovieModelDeclaration,
): { readonly model: IAutoMovieModel; readonly joints: IAutoMovieModelProducts["joints"] } {
  const scene = compiler.model.product(declaration, { type: "scene" });
  if (!scene.success) assert.fail(JSON.stringify(scene.errors));
  const joints = compiler.model.product(declaration, { type: "joints" });
  if (!joints.success) assert.fail(JSON.stringify(joints.errors));
  return { model: scene.value, joints: joints.value };
}
