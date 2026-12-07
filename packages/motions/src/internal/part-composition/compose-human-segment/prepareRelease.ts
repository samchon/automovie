import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannelClaim,
} from "@automovie/interface";

import { humanChannelClaims } from "../../action-channels/humanChannelClaims";
import { humanChannelCovers } from "../../action-channels/humanChannelCovers";
import { FADE as HUMAN_SEGMENT_CLOCK_FADE } from "../../action-placement/human-segment-clock/FADE";
import { HANDOFF } from "./HANDOFF";
import type { IRelease } from "./IRelease";
import type { IReleaseReader } from "./IReleaseReader";
import type { IReleased } from "./IReleased";
import { endsAt } from "./endsAt";
import { prepareFadeOut } from "./prepareFadeOut";
import { shares } from "./shares";

/**
 * How an overlay gives its channels back as it ends: fading to the carrier over
 * the joints no next overlay of its chain claims.
 */
export function prepareRelease(
  overlays: readonly IReleased[],
  overlay: IReleased,
): IReleaseReader {
  const fadeOut: ReturnType<typeof prepareFadeOut> = prepareFadeOut();
  const retained: readonly AutoMovieMotionHumanChannelClaim[] =
    overlays.flatMap(
      (candidate: IReleased): readonly AutoMovieMotionHumanChannelClaim[] =>
        candidate.index > overlay.index &&
        endsAt(overlay, candidate.entryTime) &&
        candidate.end > candidate.entryTime &&
        shares(overlay, candidate)
          ? candidate.channels
          : [],
    );
  const kept: boolean =
    retained.length > 0 &&
    overlay.channels.every((claim: AutoMovieMotionHumanChannelClaim): boolean =>
      humanChannelClaims(retained, claim),
    );
  const span: number = overlay.end - overlay.entryTime;
  return {
    weight: (t: number, entering: number | undefined): IRelease => {
      const remaining: number = overlay.end - t;
      return remaining >= HUMAN_SEGMENT_CLOCK_FADE ||
        (entering !== undefined &&
          Math.abs(entering - overlay.end) <= HANDOFF) ||
        kept
        ? { weight: 1, retains: false }
        : {
            weight: fadeOut(remaining, HUMAN_SEGMENT_CLOCK_FADE),
            retains: retained.length !== 0,
          };
    },
    // A short overlay must start its inherited channel at full weight.
    handoff: (t: number, release: number): number =>
      release >= 1 || span >= HUMAN_SEGMENT_CLOCK_FADE
        ? release
        : fadeOut(overlay.end - t, span),
    retains: (bone: AutoMovieHumanoidBone): boolean =>
      humanChannelCovers(retained, bone),
  };
}
