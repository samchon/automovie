import type { ICollisionGeometryReadings } from "../collision-inspection/ICollisionGeometryReadings";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { IHeldMotionStart } from "./IHeldMotionStart";
import type { IObserveLayerSettled } from "./IObserveLayerSettled";

/**
 * Optional caches shared between static and continuous collision passes across
 * one film production's placements.
 */
export interface ICollisionMotionReuse {
  /** Version-validated rigid geometry readings shared across all placements. */
  readonly readings?: ICollisionGeometryReadings;

  /** Already-collected (and optionally settled) layers at the drawn instant `to`. */
  readonly settledEnd?: ReadonlyMap<string, IObserveLayerSettled>;

  /** Previously settled snapshotted instant matching `fromSeconds`. */
  readonly previousInstant?: ICollisionMotionInstant;

  /** Callback receiving the constructed `end` instant at `to`. */
  readonly onEndInstant?: (instant: ICollisionMotionInstant) => void;

  /** An earlier drawn instant, whose parts that did not move keep their pose. */
  readonly poses?: ICollisionMotionInstant;

  /** Whether the preceding frame showed the same instant, so a longer frame is not seen. */
  readonly still?: boolean;

  /** The start of an earlier check without a comparison limit, which may begin at `fromSeconds` too. */
  readonly heldStart?: IHeldMotionStart;

  /** Receives the start that the next check can hold. */
  readonly onStart?: (start: IHeldMotionStart) => void;
}
