import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidSprayParticle,
  IAutoMovieFluidSpraySample,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { assertFluidSprayDomain } from "./assertFluidSprayDomain";
import { emitFluidSpray } from "./emitFluidSpray";
import { prepareFluidSprayEmitter } from "./prepareFluidSprayEmitter";

/**
 * Bind a domain's spray emitters once for repeated reads of its own solved
 * states; an omitted camera distance is zero.
 */
export function prepareFluidSpray(
  domain: IAutoMovieFluidDomain,
): (
  state: IAutoMovieFluidState,
  cameraDistance?: number,
) => IAutoMovieFluidSpraySample {
  const id: string = domain.id;
  const emitters: ReturnType<typeof prepareFluidSprayEmitter>[] =
    domain.sprays.map((spray) => prepareFluidSprayEmitter(domain, spray));
  return (
    state: IAutoMovieFluidState,
    cameraDistance?: number,
  ): IAutoMovieFluidSpraySample => {
    assertFluidSprayDomain(id, state.domain);
    const distance: number = cameraDistance ?? 0;
    const time: number = state.time;
    const particles: IAutoMovieFluidSprayParticle[] = [];
    for (const emitter of emitters)
      emitFluidSpray(emitter, state, time, distance, particles);
    return { step: state.step, time, particles };
  };
}
