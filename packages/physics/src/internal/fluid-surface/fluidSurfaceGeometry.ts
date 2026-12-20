import type {
  IAutoMovieFluidSurface,
  IAutoMovieFluidSurfaceGeometry,
} from "@automovie/interface";

import { prepareFluidSurfaceGeometry } from "./prepareFluidSurfaceGeometry";

/** Derive the drawable free surface of one solved state of its own domain. */
export function fluidSurfaceGeometry(
  props: IAutoMovieFluidSurfaceGeometry.IProps,
): IAutoMovieFluidSurface {
  return prepareFluidSurfaceGeometry(props.domain)(props.state);
}
