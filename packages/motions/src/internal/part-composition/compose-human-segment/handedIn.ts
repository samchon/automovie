import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMoviePose } from "@automovie/interface";

import { humanChannelCovers } from "../../action-channels/humanChannelCovers";
import type { IReleased } from "./IReleased";
import { endsAt } from "./endsAt";
import { shares } from "./shares";

/**
 * The displayed entry joints owned by an earlier overlay at the handoff, by the
 * bone's index; none for an overlay nothing hands a channel to.
 */
export function handedIn(
  overlays: readonly IReleased[],
  overlay: IReleased & {
    context: { entry: { pose: Pick<IAutoMoviePose, "joints"> } };
  },
): readonly (readonly [number, number, number] | undefined)[] {
  if (overlay.index === 0 || overlay.end <= overlay.entryTime) return [];
  const previous: readonly IReleased[] = overlays.filter(
    (candidate: IReleased): boolean =>
      candidate.index < overlay.index &&
      endsAt(candidate, overlay.entryTime) &&
      shares(candidate, overlay),
  );
  const joints: (readonly [number, number, number] | undefined)[] = [];
  if (previous.length === 0) return joints;
  for (const joint of overlay.context.entry.pose.joints)
    if (
      previous.some((candidate: IReleased): boolean =>
        humanChannelCovers(candidate.channels, joint.bone),
      )
    )
      joints[AutoMovieEngineBoneIndex[joint.bone]] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
  return joints;
}
