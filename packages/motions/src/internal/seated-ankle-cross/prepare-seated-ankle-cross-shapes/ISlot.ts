import type { AutoMovieEnginePhysics } from "@automovie/engine";

/** The stable slot and prepared bounds reader of one collider. */
export interface ISlot {
  slot: number;
  bounds: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>;
}
