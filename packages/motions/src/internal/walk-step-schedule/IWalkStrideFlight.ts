import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A gait entered in stride: one entry foot standing and the other in the air (a
 * hurdler's trail leg over the bar, the lead foot landed). The foot in the air
 * bears nothing, so it steps first, its swing leaving from where it is with the
 * velocity it entered with, and it lands one period after the standing foot's
 * stance began, as the next footfall of a gait in progress does; it stands on
 * no opening stance. How long the standing foot has stood is read from where
 * the pelvis is over it: a cruising footprint lies `front` periods of stride
 * ahead of the pelvis at its heel strike, and the pelvis has since closed on it
 * at the entry's speed. A stance met at rest has stood none, and none stands
 * longer than a cruising stance or a period, by which the foot in the air would
 * have landed.
 */

/*
 * The outgoing flight's next ground plant on the new local clock.
 */
export interface IWalkStrideFlight {
  /*
   * The first side to land.
   */
  side: AutoMovieHumanSide;

  /*
   * Seconds from the cut to that landing.
   */
  remaining: number;

  /*
   * The predecessor's next footfall frame and its contact offset.
   */
  landing?: IAutoMovieMotionHumanWalkFoot.IFoot & {
    contact?: IAutoMovieVector3;
  };
}
