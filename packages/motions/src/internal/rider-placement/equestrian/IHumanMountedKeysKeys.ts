import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { type IHumanMountedSeatsContext } from "./HumanMountedSeats";

/*
 * The records of HumanMountedKeys.
 */
/**
 * A mounted performance's keys and their transfer paths, in the carrier
 * contact's frame at the start.
 */
export interface IHumanMountedKeysKeys {
  /**
   * The seats' reading context.
   */
  seats: IHumanMountedSeatsContext;

  /**
   * Each figure's key posture.
   */
  keys: IAutoMovieMotionHumanPosture[];

  /**
   * The hips at each key, metres.
   */
  middles: IAutoMovieVector3[];

  /**
   * Each transfer's leg arcs over the carrier, metres, by side.
   */
  arcs: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>[];

  /**
   * The ball each foot kept on its rest pivots about, metres, by side.
   */
  pivots: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>[];
}
