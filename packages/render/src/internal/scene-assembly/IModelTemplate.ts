import type { IAutoMovieGeometryError } from "@automovie/interface";

import type { IModelPartTemplate } from "./IModelPartTemplate";
import type { IUndrawnPartTemplate } from "./IUndrawnPartTemplate";

/** What every copy of one model shares, built once from its declaration. */
export interface IModelTemplate {
  readonly parts: readonly (IModelPartTemplate | IUndrawnPartTemplate)[];
  /** The findings of each part whose geometry had any, by part id. */
  readonly geometryFindings: ReadonlyMap<
    string,
    readonly IAutoMovieGeometryError[]
  >;
  /** Bytes of all sparse morph textures. */
  readonly morphBytes: number;
}
