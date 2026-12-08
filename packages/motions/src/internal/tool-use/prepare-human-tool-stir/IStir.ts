import type {
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Vessel geometry and reach needed for the stirring circle. */
export interface IStir {
  /**
   * The vessel's name.
   */
  subject: string;

  /**
   * The vessel's declared inside: its floor and width.
   */
  inside: Pick<IAutoMovieAffordance, "frame" | "width">;

  /**
   * The vessel's declared rim.
   */
  rim: Pick<IAutoMovieAffordance, "frame">;

  /**
   * The vessel's world frame.
   */
  frame: IAutoMovieRigidTransform;

  /**
   * The performer's forward.
   */
  forward: IAutoMovieVector3;

  /**
   * The spoon's reach from its grip to its face, metres.
   */
  length: number;

  /**
   * The performer's forearm, metres.
   */
  forearm: number;
}
