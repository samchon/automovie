import type { GarmentPoint } from "./GarmentPoint";

/** A place on a tube by its level and lane, in the garment's frame. */
export type GarmentTubeSpot = (level: number, lane: number) => GarmentPoint;
