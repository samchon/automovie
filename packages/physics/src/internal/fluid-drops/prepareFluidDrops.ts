import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrop,
  IAutoMovieFluidDrops,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { assertFluidDropsDomain } from "./assertFluidDropsDomain";
import { emitFluidDrops } from "./emitFluidDrops";
import { prepareFluidEmitter } from "./prepareFluidEmitter";

/** Bind a domain's emitters once for repeated reads of its own solved states. */
export function prepareFluidDrops(
  domain: IAutoMovieFluidDomain,
  depthAt?: (cell: number, birthTime: number) => number,
): (state: IAutoMovieFluidState) => IAutoMovieFluidDrops {
  const id: string = domain.id;
  const emitters: ReturnType<typeof prepareFluidEmitter>[] =
    domain.emitters.map((emitter) => prepareFluidEmitter(domain, emitter));
  return (state: IAutoMovieFluidState): IAutoMovieFluidDrops => {
    assertFluidDropsDomain(id, state.domain);
    const time: number = state.time;
    const particles: IAutoMovieFluidDrop[] = [];
    for (const emitter of emitters)
      emitFluidDrops(emitter, state, time, particles, depthAt);
    return { step: state.step, time, particles };
  };
}
