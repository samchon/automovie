import type {
  IAutoMovieFluidDomain,
  IAutoMovieSpaceLayer,
} from "@automovie/interface";

/** One fluid lattice measured against one basin space and its descendants. */
export interface IStrayCellProps {
  environment: IAutoMovieSpaceLayer;
  space: string;
  domain: IAutoMovieFluidDomain;
}
