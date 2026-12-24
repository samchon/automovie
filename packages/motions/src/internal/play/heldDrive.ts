import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDriveKeys,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";

/**
 * Hold a handle while the joint under it goes through its travels.
 *
 * The hand follows the handle wherever the joint carries it, so a handle on a slider or
 * a fold that comes back needs one grip.
 */
export function heldDrive(
  props: heldDrive.IProps,
): readonly IAutoMovieMotionHumanOperand<string>[] {
  const { prop, articulation, handle, side, keys, start, time, release, end } = props;
  return [
    AutoMovieMotionHumanMechanism.drive<string>({ prop, articulation, keys }),
    AutoMovieMotionHumanGrip.on<string>({
      target: { type: "site", entity: prop, site: handle },
      side,
      start,
      time,
      release,
      back: end,
      take: false,
    }),
  ];
}

/** Companion types of {@link heldDrive}. */
export namespace heldDrive {
  export interface IProps extends IAutoMovieMotionHumanDriveKeys<string> {
    /** The gripped site, which rides the joint. */
    readonly handle: string;

    readonly side: AutoMovieHumanSide;

    /** The instant the hand sets out. */
    readonly start: string;

    /** The instant it has closed. */
    readonly time: string;

    /** The instant it lets go. */
    readonly release: string;

    /** The instant it is back. */
    readonly end: string;
  }
}
