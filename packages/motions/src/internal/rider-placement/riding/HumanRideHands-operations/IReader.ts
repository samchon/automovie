import type { AutoMovieCoreRigidCarrierSample } from "@automovie/core";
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
    sample?: AutoMovieCoreRigidCarrierSample.IRead,
    state?: () => Readonly<Record<string, number>>,
  ) => IHumanRideHandsMaterialGrip;
  across: NonNullable<IAutoMovieMotionHumanMountRider.IHoldGrip["across"]> | undefined;
  cross: number | undefined;
}
