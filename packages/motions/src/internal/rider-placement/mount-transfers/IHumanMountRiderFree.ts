import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * What a seated rider's own body gives to stay on a mount's parts: the ankle
 * that points a foot down to a pedal the leg would not reach, and the trunk
 * that leans forward to a bar the arms would not reach.
 */
/**
 * A free wrist as the posture shows it, and the point its elbow bends toward
 * there: the arm goal's own pole, or the elbow the fit placed.
 */
export interface IHumanMountRiderFree extends IAutoMovieRigidTransform {
  /**
   * The point the elbow bends toward, world metres; none when the fit did not
   * place the elbow.
   */
  pole?: IAutoMovieVector3;
}
