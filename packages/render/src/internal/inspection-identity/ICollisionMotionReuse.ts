import type { ICollisionGeometryReadings } from "../collision-inspection/ICollisionGeometryReadings";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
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
}
