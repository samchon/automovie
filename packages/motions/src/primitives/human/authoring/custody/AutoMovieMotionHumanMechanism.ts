import type {
  IAutoMovieMotionHumanDriveKeys,
  IAutoMovieMotionHumanPartDrive,
} from "@automovie/interface";

/**
 * Declares how a joint of a prop travels while somebody sits on it, stands on it or
 * lets it run: the swivel of a chair, a turntable, a swinging lid.
 *
 * Use `AutoMovieMotionHumanGrip` for a joint that a hand moves.
 *
 * @example
 *   // The chair turns 25 degrees to its left and back.
 *   const swivel = AutoMovieMotionHumanMechanism.drive({
 *     prop: "chair", articulation: "swivel",
 *     keys: [
 *       { time: "start", travel: 0 }, { time: "turned", travel: 25, stop: true }, { time: "end", travel: 0 },
 *     ],
 *   });
 */
export namespace AutoMovieMotionHumanMechanism {
  /**
   * Move one joint of a prop through its travels.
   *
   * @param props The prop, its joint and how far it has moved at each instant.
   * @returns The drive of that joint.
   */
  export function drive<Instant extends string>(
    props: IAutoMovieMotionHumanDriveKeys<Instant>,
  ): IAutoMovieMotionHumanPartDrive<Instant> {
    return { type: "drive", props };
  }
}
