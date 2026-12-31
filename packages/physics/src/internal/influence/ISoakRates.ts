import type { INumberRates } from "./INumberRates";
import type { IPlaceRates } from "./IPlaceRates";
import type { IRates } from "./IRates";
import type { IWaterRates } from "./IWaterRates";

/** How a solid lies in a fluid over a time. */
export interface ISoakRates {
  /** The share of the solid that is in it. */
  readonly wet: INumberRates;

  /** The middle of the solid. */
  readonly middle: ISoakRates.IPoint;

  /** Its eight parts, none for a fluid without a surface. */
  readonly parts: readonly ISoakRates.IPart[];
}
export namespace ISoakRates {
  /** A place of the solid in the fluid. */
  export interface IPoint {
    readonly place: IPlaceRates;

    /** The way to it from the origin of the link. */
    readonly lever: IRates;

    /** The fluid there. */
    readonly water: IWaterRates.IMeeting;
  }

  /** The middle of one part. */
  export interface IPart extends IPoint {
    /** The share of the part that is in the fluid. */
    readonly share: INumberRates;

    /** Half of its height along the normal of the surface, metres. */
    readonly span: INumberRates;
  }
}
