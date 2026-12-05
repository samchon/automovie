import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import { type IHumanMountedSeatsPart } from "./HumanMountedSeats";

/**
 * A supporting part, the point it rests on and the window it holds: two
 * contacts of one part are two by their points.
 */
export interface IHumanMountedMembersSupport {
  part: IHumanMountedSeatsPart | "seat";
  point?: string | undefined;
  window: IAutoMovieMotionHumanContactWindow;
}
