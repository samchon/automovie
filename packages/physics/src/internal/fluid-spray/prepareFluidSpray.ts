import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidSprayParticle,
  IAutoMovieFluidSpraySample,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { assertFluidSprayDomain } from "./assertFluidSprayDomain";
import { emitFluidSpray } from "./emitFluidSpray";
import { prepareFluidSprayEmitter } from "./prepareFluidSprayEmitter";

/** Bind a domain's spray emitters once for repeated reads of its own solved states. */
export function prepareFluidSpray(
  domain: IAutoMovieFluidDomain,
): (state: IAutoMovieFluidState) => IAutoMovieFluidSpraySample {
  const id: string = domain.id;
  const emitters: ReturnType<typeof prepareFluidSprayEmitter>[] =
    domain.sprays.map((spray) => prepareFluidSprayEmitter(domain, spray));
  return (state: IAutoMovieFluidState): IAutoMovieFluidSpraySample => {
    assertFluidSprayDomain(id, state.domain);
    const time: number = state.time;
    const particles: IAutoMovieFluidSprayParticle[] = [];
    for (const emitter of emitters)
      emitFluidSpray(emitter, state, time, particles);
    return { step: state.step, time, particles };
  };
}
