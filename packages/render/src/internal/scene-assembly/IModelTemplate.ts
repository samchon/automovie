import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type { IAutoMovieGeometryError } from "@automovie/interface";

import type { IAutoMovieRenderDrawingGroup } from "../../scene/mesh/IAutoMovieRenderDrawingGroup";
import type { IDrawFault } from "../draw-faults/IDrawFault";
import type { IModelAssembly } from "./IModelAssembly";
import type { IModelBody } from "./IModelBody";
import type { IModelPartTemplate } from "./IModelPartTemplate";
import type { IRigRest } from "./IRigRest";
import type { IUndrawnPartTemplate } from "./IUndrawnPartTemplate";

/** What every copy of one model shares, built once from its declaration. */
export interface IModelTemplate {
  /** The links of its rig at rest, or `null` for a model without one. */
  readonly rest: IRigRest | null;

  readonly parts: readonly (IModelPartTemplate | IUndrawnPartTemplate)[];
  /** The findings of each part whose geometry had any, by part id. */
  readonly geometryFindings: ReadonlyMap<
    string,
    readonly IAutoMovieGeometryError[]
  >;
  /** What is told of rigid parts that lie in each other, for a model with a rig. */
  readonly overlaps: readonly IDrawFault[];

  /** How its parts may lie in one another as it moves, for a model with a rig. */
  readonly body: IModelBody | undefined;

  /** How the parts of a model without a rig stand, once its first copy was mounted. */
  assembly?: IModelAssembly;

  /** Bytes of all sparse morph textures. */
  readonly morphBytes: number;

  /** What the skins of the model are solved by, prepared at the first call. */
  readonly skins: () => AutoMovieGeometrySkinKeys.IModel;

  /** Optional drawing-group provenance supplied at template preparation (#8822). */
  readonly drawingGroups?: readonly IAutoMovieRenderDrawingGroup[];
}
