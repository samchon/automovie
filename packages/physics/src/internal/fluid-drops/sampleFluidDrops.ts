import type {
  IAutoMovieFluidDrops,
  IAutoMovieSampleFluidDrops,
} from "@automovie/interface";

import { prepareFluidDrops } from "./prepareFluidDrops";

/** Sample every emitter of a domain, in declaration order, at one solved state of it. */
export function sampleFluidDrops(
  props: IAutoMovieSampleFluidDrops.IProps,
): IAutoMovieFluidDrops {
  return prepareFluidDrops(props.domain)(props.state);
}
