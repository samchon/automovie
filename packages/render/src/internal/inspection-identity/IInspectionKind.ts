import type {
  IAutoMovieInspectionKindStyle,
  IAutoMovieListInspectionKindsProps,
} from "@automovie/interface";


/** A kind of mark the inspection makes, and what it needs to make one. */
export interface IInspectionKind extends IAutoMovieInspectionKindStyle {
  /** The member of the request that must ask for something. */
  readonly request?: keyof IAutoMovieListInspectionKindsProps["request"];
}
