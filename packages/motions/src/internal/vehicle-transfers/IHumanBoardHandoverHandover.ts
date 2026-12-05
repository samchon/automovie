import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
} from "@automovie/interface";

/*
 * The hand-over of a boarding's hold on a partner: a passenger swung up behind
 * a rider takes off holding the rider with one hand, and a hand on the rider's
 * far side would reach around behind the rider's back once the passenger is
 * behind it, the forearm through the rider. The other hand takes the rider's
 * waist on its own side before the first lets go, so a hand holds the rider
 * throughout, as a passenger keeps hold while settling behind a rider.
 */
/**
 * A hand-over: the other hand, the waist it takes and the two local seconds.
 */
export interface IHumanBoardHandoverHandover {
  /**
   * The hand that takes over.
   */
  side: AutoMovieHumanSide;

  /**
   * The partner's waist it holds: the side of the pelvis on its own side.
   */
  region: AutoMovieHumanoidRegion;

  /**
   * When it takes its hold, local seconds: the first instant the trajectory's
   * still problem holds both hands.
   */
  takes: number;

  /**
   * When the first hand lets go, local seconds: the last instant from the
   * taking at which the trajectory's still problem holds both hands.
   */
  lets: number;
}
