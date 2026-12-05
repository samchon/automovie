import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A timed stop or pass key for the ankle position and foot rotation. */
export interface IHumanLegKey {
  /** Whether the foot rests here or passes through. */
  type: "stop" | "pass";

  /** The motion's second. */
  time: number;

  /** The ankle, metres, in the world or in the keys' input. */
  ankle: IAutoMovieVector3;

  /** The foot's rotation. */
  rotation: IAutoMovieQuaternion;
}
