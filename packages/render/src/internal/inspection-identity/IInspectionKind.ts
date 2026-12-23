import type {
  IAutoMovieInspectionKindStyle,
  IAutoMovieListInspectionKindsProps,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/** A kind of mark the inspection makes, and what it needs to make one. */
export interface IInspectionKind extends IAutoMovieInspectionKindStyle {
  /** The member of the request that must ask for something. */
  readonly request?: keyof IAutoMovieListInspectionKindsProps["request"];

  /** The member of the drawn subject that supplies the kind. */
  readonly subject?: keyof IAutoMovieRenderDrawScene;
}
