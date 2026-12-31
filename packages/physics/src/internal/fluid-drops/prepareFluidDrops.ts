import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrop,
  IAutoMovieFluidDrops,
} from "@automovie/interface";

import type { IFluidMoment } from "./IFluidMoment";
import { assertFluidDropsDomain } from "./assertFluidDropsDomain";
import { emitFluidDrops } from "./emitFluidDrops";
import { prepareFluidEmitter } from "./prepareFluidEmitter";

/**
 * Bind a domain's emitters once for repeated reads of its own solved states.
 *
 * @param depthAt The depth of a cell at the second at which a drop is born. Without it
 *   every drop starts from the depth of the state that is read.
 */
export function prepareFluidDrops(
  domain: IAutoMovieFluidDomain,
  depthAt?: (cell: number, birthTime: number) => number,
): (state: IFluidMoment) => IAutoMovieFluidDrops {
  const id: string = domain.id;
  const emitters: ReturnType<typeof prepareFluidEmitter>[] =
    domain.emitters.map((emitter) => prepareFluidEmitter(domain, emitter));
  return (state: IFluidMoment): IAutoMovieFluidDrops => {
    assertFluidDropsDomain(id, state.domain);
    const { step, time, depth } = state;
    const birthDepth: (cell: number, birthTime: number) => number =
      depthAt ?? ((cell: number): number => depth[cell]!);
    const particles: IAutoMovieFluidDrop[] = [];
    for (const emitter of emitters)
      emitFluidDrops(emitter, time, particles, birthDepth);
    return { step, time, particles };
  };
}
