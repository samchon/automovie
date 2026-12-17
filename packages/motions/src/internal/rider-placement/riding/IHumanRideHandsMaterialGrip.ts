import type { IAutoMovieMotionHumanMountRider } from "@automovie/interface";

import type { IPreparedRideReinPalm } from "../equestrian/IPreparedRideReinPalm";

/*
 * The hands of a ride (`HumanRide`): the support's points they are told to
 * hold, checked against the support, the trunk's lean that brings them in
 * reach, where each point is at a film second, and the fingers closed on the
 * support's own colliders where the ride begins.
 */
/**
 * Material-aware round handles and rein contacts over the ride's ordinary
 * hold geometry.
 */
export interface IHumanRideHandsMaterialGrip
  extends IAutoMovieMotionHumanMountRider.IHoldGrip {
  /**
   * Metres from the palm centreline to its skin at the authored holding
   * station.
   */
  palmDepth?: number;
  /** Signed roll of the palm around a round handle, in degrees. */
  roll?: number;
  /**
   * A rein meets the body's actual wrist-relative palm surface.
   */
  reinPalm?: IPreparedRideReinPalm;
  /**
   * Degrees a hold turns about its outward normal from fingers square
   * across the line: the angle the line crosses the fist at
   * (`crossRideReinGrip`); none holds the fingers square.
   */
  cross?: number;
}
