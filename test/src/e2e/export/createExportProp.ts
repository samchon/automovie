import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { sdkPlay } from "../../fixtures/e2e-template-sdk/internal/sdkPlay";
import { drawnModel } from "../../internal/export/drawnModel";

/**
 * Give what the delivery of a prop is measured with.
 *
 * @param parts The part whose middle each named affordance marks.
 */
export function createExportProp(
  compiler: AutoMovieCompiler,
  declaration: IAutoMovieModelDeclaration,
  played: sdkPlay.IPlayed,
  parts: Readonly<Record<string, string>>,
): createExportProp.IExportProp {
  const affordances = compiler.model.product(declaration, {
    type: "affordances",
  });
  if (!affordances.success) assert.fail(JSON.stringify(affordances.errors));
  return {
    model: drawnModel(compiler, declaration).model,
    played,
    handles: Object.entries(parts).map(([name, part]) => {
      const affordance = affordances.value.find(({ id }) => id === name);
      assert.ok(affordance, `${declaration.id} has no affordance ${name}.`);
      return { part, at: affordance.frame.translation };
    }),
  };
}
export declare namespace createExportProp {
  /** A prop without joints and the staging in which it is the body of the same id. */
  export interface IExportProp {
    readonly model: IAutoMovieModel;
    readonly played: sdkPlay.IPlayed;

    /** Parts that a hand holds, with the middle of each in the frame of the model. */
    readonly handles: readonly { readonly part: string; readonly at: IAutoMovieVector3 }[];
  }
}
