import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

import type { ICollider as IBindHumanSimulationGripsCollider } from "./ICollider";

/**
 * One grip of one simulated performer on another.
 */
export interface IGrip {
  /**
   * The gripping performer's place among the simulated performers.
   */
  gripper: number;

  /**
   * The gripped performer's place among them.
   */
  gripped: number;

  /**
   * The gripping hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The actuator chain, proximal to distal, ending at the segment carrying
   * the hand.
   */
  chain: AutoMovieHumanoidBone[];

  /**
   * The hand's collider, on the segment that carries it.
   */
  source: IBindHumanSimulationGripsCollider;

  /**
   * The partner's collider.
   */
  target: IBindHumanSimulationGripsCollider;

  /**
   * First step the grip holds.
   */
  start: number;

  /**
   * The step after the last the grip holds.
   */
  end: number;
}
