import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieHumanInput,
  IAutoMovieModelProducts,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { figureRig } from "../../fixtures/e2e-template-sdk/internal/figureRig";

/** Read the polygon figure of a person: its rig, and each rigid part with the link that carries it. */
export function readPolygonFigure(
  compiler: AutoMovieCompiler,
  human: IAutoMovieHumanInput,
): readPolygonFigure.IFigure {
  const body = compiler.model.product(human, { type: "humanoid" });
  if (!body.success) assert.fail(JSON.stringify(body.errors));
  const polygon = compiler.model.product(human, { type: "polygon" });
  if (!polygon.success) assert.fail(JSON.stringify(polygon.errors));
  const carriers: ReadonlyMap<string, string> = new Map(
    body.value.joints.map(({ bone, carrier }) => [bone, carrier]),
  );
  return {
    joints: body.value.joints,
    rig: figureRig(body.value.joints),
    parts: polygon.value.parts.map(({ id, geometry }): readPolygonFigure.IPart => {
      const carrier: string | undefined = carriers.get(id);
      assert.ok(carrier !== undefined, `No joint carries ${id}.`);
      assert.ok(geometry.type === "mesh" && geometry.mesh.indices, id);
      return {
        id,
        carrier,
        positions: [...geometry.mesh.positions],
        indices: [...geometry.mesh.indices],
      };
    }),
  };
}

/** What {@link readPolygonFigure} gives. */
export declare namespace readPolygonFigure {
  /** A person drawn with rigid parts. */
  export interface IFigure {
    readonly joints: IAutoMovieModelProducts.IHumanoid["joints"];

    /** The links in the T-pose. */
    readonly rig: IAutoMovieSkinRig;
    readonly parts: readonly IPart[];
  }

  /** One rigid part at rest, in metres in the frame of the model. */
  export interface IPart {
    readonly id: string;

    /** Link that moves it. */
    readonly carrier: string;
    readonly positions: readonly number[];
    readonly indices: readonly number[];
  }
}
