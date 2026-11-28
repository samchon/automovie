import { AutoMovieEnginePopulationRuntime } from "@automovie/engine";
import type {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieInstanceSlot,
} from "@automovie/interface";

/*
 * Regenerate one exact instance from compact compiled parameters.
 *
 * The member law is the engine's instanceSlot, the one a compiled set's
 * bounds are measured with and a shot source's oracle answers through, so the
 * member drawn here is the member the compiled record holds. A viewer copy of
 * that law agreed on every valid record but refused less, and drew a
 * hand-edited record the engine refuses as members
 * painted with no swatch.
 *
 * Engine refusal propagates for an invalid slot, missing/inconsistent route
 * snapshot, invalid explicit prototype or empty palette.
 * buildInstancedInstanceSet regenerates each chunk before that chunk's batch
 * construction; earlier representations or chunks may already exist and its
 * acquisition owner rolls them back. No partial handle is returned as a
 * completed set.
 */
export function regenerateInstanceSlot(
  instanceSet: IAutoMovieCompiledInstanceSet,
  slot: number,
): IAutoMovieInstanceSlot {
  return AutoMovieEnginePopulationRuntime.instanceSlot(instanceSet, slot);
}
