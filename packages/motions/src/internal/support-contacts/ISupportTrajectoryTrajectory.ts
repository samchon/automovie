import type {
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISupportTrajectoryStaged } from "../locomotion/ISupportTrajectoryStaged";
import type { PrepareSupportIntervalMaterial } from "../locomotion/PrepareSupportIntervalMaterial";
import type { ISupportStationClearance } from "../stationing/ISupportStationClearance";
import { type ISupportContactPlaced } from "./ISupportContactPlaced";
import { type ISupportContactStance } from "./ISupportContactStance";
import type { SupportWindowsObserve } from "./SupportWindowsObserve";

/*
 * The fixed-geometry requirements a staged route hands the support law: world
 * waypoints a stepping foot passes over an edge, the contacts whose foot bears
 * flat with a level heel, and a reader of each published window. The support
 * law (`support.plan`) owns the keys and the clock; this module owns only the
 * goals and writers those requirements add.
 */

/**
 * The requirements of one staged route; each is optional.
 */
export interface ISupportTrajectoryTrajectory {
  /** The first stance is the already verified material contact set at time zero. */
  openingStance?: true;

  /**
   * The route's placed stances, including the contact identities its other
   * readers use. Prepare these from the same stances the support law solves.
   */
  placements?: readonly ISupportContactStance[];

  /**
   * Ordered world points, metres, the toe joint of a foot stepping from
   * `previous` to `next` passes over; the ordinary mid-step swing when
   * undefined or empty.
   */
  via?(
    previous: IAutoMovieMotionHumanSupport.IContact,
    next: IAutoMovieMotionHumanSupport.IContact,
  ): readonly IAutoMovieVector3[] | undefined;

  /**
   * Whether a foot bearing on this contact keeps its sole flat with the heel
   * level.
   */
  level?(contact: IAutoMovieMotionHumanSupport.IContact): boolean;

  /**
   * Told of each published contact window with the contact that opened it.
   */
  observe?: SupportWindowsObserve;

  /**
   * The place and outward normal the route staged for a contact, read by the
   * contact's identity in the plan; the contact's own target when undefined.
   */
  staged?(contact: ISupportContactPlaced): ISupportTrajectoryStaged | undefined;

  /**
   * The named material frame a staged route keeps through an interval.
   * Omission keeps the solved world endpoint motion.
   */
  material?: PrepareSupportIntervalMaterial;

  /**
   * The contact's point must stay on its authored material station. Fit it
   * within half the film slip bound at each key so two retained keys cannot
   * drift apart by more than the full bound.
   */
  fixedStation?(contact: ISupportContactPlaced): boolean;

  /**
   * What an interval between fixed stations keeps clear besides them; read
   * only with `fixedStation`.
   */
  stationClearance?: ISupportStationClearance;
}
