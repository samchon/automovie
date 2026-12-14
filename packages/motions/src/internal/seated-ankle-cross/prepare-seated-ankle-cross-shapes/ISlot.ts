import type { AutoMovieCorePhysics } from "@automovie/core";

/** The stable slot and prepared bounds reader of one collider. */
export interface ISlot {
  slot: number;
  bounds: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeBounds>;
}
