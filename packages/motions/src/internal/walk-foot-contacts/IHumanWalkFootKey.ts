import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A foot's place at one second of a walk.
 */
export interface IHumanWalkFootKey {
  /**
   * Whether the foot rests here or passes through.
   */
  type: "stop" | "pass";

  /**
   * Seconds from the first foot's leaving.
   */
  time: number;

  /**
   * The ankle, world metres.
   */
  ankle: IAutoMovieVector3;

  /**
   * The foot's rotation.
   */
  rotation: IAutoMovieQuaternion;

  /**
   * The toes' extension from the foot, degrees.
   */
  toes: number;
}
