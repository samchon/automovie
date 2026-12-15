import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanMountOnTrajectoriesPropsCrossing } from "./IHumanMountOnTrajectoriesPropsCrossing";
import type { IHumanSwungLegSwing } from "./IHumanSwungLegSwing";
import type { IMountPalmStation } from "./IMountPalmStation";
import type { prepareSeatedPalms } from "./prepareSeatedPalms";

/*
 * What the climb's limb trajectories read.
 */
/**
 * The climb's plan, its timing and the swinging legs.
 */
export interface IHumanMountOnTrajectoriesProps {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The climb's lower-body plan, before its swing keys.
   */
  plan: IAutoMovieMotionHumanActionPlan;

  /**
   * The entry's pose, the hands' hanging rest.
   */
  pose: IAutoMoviePose;

  /**
   * The flat palms' extents and thigh-local surface readers.
   */
  palms: ReturnType<typeof prepareSeatedPalms>;

  /** The same rider's placements with these prepared palms, for settlement. */
  palmStations?: Map<number, IMountPalmStation>;

  /**
   * The climb's length to seated, seconds.
   */
  climb: number;

  /** Elapsed climb time divided by the original reach duration. */
  tempo: number;

  /**
   * The plan's length, seconds.
   */
  duration: number;

  /**
   * The seated phase has a fitted seat and foot supports.
   */
  materialSeat?: true;

  /**
   * The far leg when its crossing uses prepared joint keys.
   */
  crossing?: IHumanMountOnTrajectoriesPropsCrossing;

  /**
   * Each leg's swing, the seconds it leaves and lands, or none.
   */
  swing: (side: AutoMovieHumanSide) => IHumanSwungLegSwing | null;
}
