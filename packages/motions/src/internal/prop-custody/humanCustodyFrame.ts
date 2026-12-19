import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
} from "@automovie/interface";

/*
 * The custody owner's private solver: the frame a destination names, the bone
 * a worn prop rides, the grip window that keeps a prop in its hand, and the
 * closed-form turn that keeps a held prop upright.
 *
 * A held prop's frame is a constant of the hand's grip frame (the grip
 * socket's point with the hand bone's rotation) from the instant its grip
 * closed (`motionHumanHeld`), so every rule here is a rigid transform of the
 * hand's goal, never a state carried between seconds.
 */

/**
 * The frame a destination names, for the hand's goal and for measuring the
 * reach to it: a resting frame as given, a worn prop's seat, or its bone or
 * region with the authored offset, a mount's receiving socket.
 */
export function humanCustodyFrame(
  destination: IAutoMovieMotionHumanCustody.IDestination,
): IAutoMovieMotionFrameTarget {
  switch (destination.type) {
    case "rest":
      return destination.on;
    case "wear":
      // The worn prop rides the bone of `on`; its landing is the seat when
      // one is stated.
      return destination.seat !== undefined
        ? destination.seat
        : destination.offset === undefined
          ? destination.on
          : {
              type: "offset",
              of: destination.on,
              transform: destination.offset,
            };
    case "mount":
      return {
        type: "site",
        entity: destination.entity,
        site: destination.site,
      };
  }
}
