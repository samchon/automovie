import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A long prop held in one hand or two, placed by its line: the carrying hand's
 * grip, the prop's axis from that grip to its end, and its roll about that
 * axis. Each hand holds the prop rigidly as it took it
 * (`motionHumanHeld`), so the prop's frame fixes every holding hand's
 * rotation and grip: a vaulter's top hand and the lower hand a pole's length
 * apart along it.
 *
 * The roll is free, the prop being held round its axis, so it is chosen to keep
 * the arms at their ease: each hand's way from the wrist toward its elbow, as
 * the hand sits on the forearm at the wrist's neutral, turned as near as it
 * goes to the way from the grip to that arm's shoulder, which leaves the elbow
 * between them and the wrist and the forearm twist near their neutral. The roll
 * ψ maximising Σ (R(ψ) v_k) · t_k about the axis a is ψ = atan2(B, A), A = Σ
 * (v_k · t_k − (a · v_k)(a · t_k)), B = Σ (a × v_k) · t_k.
 */

/**
 * A hand holding the prop.
 */
export interface IWalkPoleFrameHand {
  /**
   * The hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The prop's frame in the hand's grip frame: inverse(hand) times prop, the
   * grip socket its origin.
   */
  held: IAutoMovieRigidTransform;

  /**
   * The grip from the wrist, metres, in the hand bone's axes.
   */
  socket: IAutoMovieVector3;

  /**
   * The unit way from the wrist toward the elbow with the wrist at its
   * neutral, in the hand bone's axes.
   */
  proximal: IAutoMovieVector3;

  /**
   * The hand's grip in the prop's frame, metres.
   */
  grip: IAutoMovieVector3;
}
