/** A fitted radius whose control polygon reaches zero or less in one span. */
export class RecoveryExtentRefusal extends Error {
  public override readonly name: string = "RecoveryExtentRefusal";

  /** Which radius, over which heights and how low its controls go. */
  public readonly extent: RecoveryExtentRefusal.IExtent;

  public constructor(extent: RecoveryExtentRefusal.IExtent) {
    super(
      `non-positive-extent: ${extent.profile} falls to ${extent.lowestMm} mm between heights ${extent.lowerYMm} and ${extent.upperYMm} mm`,
    );
    this.extent = extent;
  }
}
export namespace RecoveryExtentRefusal {
  /** Measured place of the refused radius. */
  export interface IExtent {
    /** Radius along X or Z. */
    readonly profile: "radiusX" | "radiusZ";

    /** Lower end of the span, millimetres. */
    readonly lowerYMm: number;

    /** Upper end of the span, millimetres. */
    readonly upperYMm: number;

    /** Lowest Bernstein control of the radius in the span, millimetres. */
    readonly lowestMm: number;
  }
}
