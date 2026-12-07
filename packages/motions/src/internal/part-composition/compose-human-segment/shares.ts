import type {
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { humanChannelClaims } from "../../action-channels/humanChannelClaims";

/**
 * Whether two overlays claim a channel in common.
 */
export function shares(
  a: Pick<IAutoMovieMotionHumanSegment.IOverlay, "channels">,
  b: Pick<IAutoMovieMotionHumanSegment.IOverlay, "channels">,
): boolean {
  return (
    a.channels.some((channel: AutoMovieMotionHumanChannelClaim): boolean =>
      humanChannelClaims(b.channels, channel),
    ) ||
    b.channels.some((channel: AutoMovieMotionHumanChannelClaim): boolean =>
      humanChannelClaims(a.channels, channel),
    )
  );
}
