import type {
  IAutoMovieFluidSpraySample,
  IAutoMovieSampleFluidSpray,
} from "@automovie/interface";

import { prepareFluidSpray } from "./prepareFluidSpray";

/**
 * Sample every spray emitter of a domain, in declaration order, at one solved
 * state of that domain; an omitted camera distance is zero.
 */
export function sampleFluidSpray(
  props: IAutoMovieSampleFluidSpray.IProps,
): IAutoMovieFluidSpraySample {
  return prepareFluidSpray(props.domain)(props.state, props.cameraDistance);
}
