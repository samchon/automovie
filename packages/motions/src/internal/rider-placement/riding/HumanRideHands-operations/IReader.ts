import type { AutoMovieEngineRigidCarrierSample } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanMountRider,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanRideHandsMaterialGrip } from "../IHumanRideHandsMaterialGrip";

/**
 * A hold's reader and the side of the axis its fingers keep.
 */
export interface IReader {
  left: boolean;
  at: (
    film: number,
    frame: IAutoMovieRigidTransform,
    sample?: AutoMovieEngineRigidCarrierSample.IRead,
  ) => IHumanRideHandsMaterialGrip;
  across: NonNullable<IAutoMovieMotionHumanMountRider.IHoldGrip["across"]> | undefined;
  cross: number | undefined;
}
