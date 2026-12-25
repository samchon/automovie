import type { IClearanceSolid } from "../clearance/IClearanceSolid";
import type { IClearanceWorkspace } from "../clearance/IClearanceWorkspace";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseMeshOrder } from "./ILooseMeshOrder";
import type { ILooseMeshShape } from "./ILooseMeshShape";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseWall } from "./ILooseWall";

/** What holds for sheets and volumes between two known seconds. */
export interface ILooseMeshSpan {
  /** Every point of theirs with every solid that it may meet. */
  readonly pairs: readonly ILoosePair[];

  /** Every sheet and volume with every solid that it does not pass freely, by its number times the count of all solids plus that of the solid. */
  readonly walls: ReadonlyMap<number, ILooseWall>;

  /** Each solid as its distance from a triangle is read, or `null` for one whose points tell everything or that has no distance. */
  readonly solids: readonly (IClearanceSolid | null)[];

  /** Buffers for these distances. */
  readonly work: IClearanceWorkspace;

  /** Every two matters with a sheet or a volume among them that do not pass each other freely, by the first times the count of all matters plus the second. */
  readonly crosses: ReadonlyMap<number, ILooseCross>;

  /** The same for every two that pass each other against a stated force. */
  readonly passes: ReadonlyMap<number, ILooseCross>;

  /** Holds that act and that have one point on what leads. Such a point goes with it. */
  readonly pins: readonly ILooseMeshSpan.IPin[];

  /** Numbers of all others that act and have a point of a sheet or a volume. */
  readonly holds: readonly number[];

  /** The order in which each matter is solved. Cords have an empty one. */
  readonly orders: readonly ILooseMeshOrder[];

  /** The sheets and volumes at their rest shape of a second. */
  readonly shape: (second: number) => ILooseMeshShape;
}
export namespace ILooseMeshSpan {
  /** A point that goes with something that leads. */
  export interface IPin {
    /** Number of the hold. */
    readonly hold: number;

    /** Number of the point. */
    readonly point: number;

    /** Whether the point is the first end of the hold. */
    readonly first: boolean;
  }
}
