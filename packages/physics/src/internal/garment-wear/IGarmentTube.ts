/** A vector in the garment's frame: toward the wearer's left, up and forward, metres. */
export type GarmentPoint = readonly [left: number, up: number, front: number];

/** A part of the body as sections along its axis, in the garment's frame. */
export interface IGarmentTube {
  /**
   * The axis at a level: metres above the garment's origin on the trunk, the neck,
   * the head and the legs, and metres from the shoulder joint toward the hand on an arm.
   */
  readonly axis: (level: number) => IGarmentTube.IFrame;

  /** Sections at equal steps, the first at the lowest level. */
  readonly rows: readonly IGarmentTube.IRow[];
}
export namespace IGarmentTube {
  export interface IFrame {
    readonly origin: GarmentPoint;

    /** Unit axis, and the unit directions in the section: toward its side and its front. */
    readonly along: GarmentPoint;

    /** The wearer's left, or the top of an arm. */
    readonly side: GarmentPoint;
    readonly front: GarmentPoint;
  }

  export interface IRow {
    readonly level: number;

    /** The section's middle, by `side` and `front` from the axis. */
    readonly centre: readonly [number, number];

    /** Distance from the middle to the convex outline at equal angles from `side` over `front`. */
    readonly radii: Float64Array;
  }
}
