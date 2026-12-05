import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { humanFixtureBody } from "../../features/internal/fixtures/humanFixtureBody";

/**
 * A meeting mesh key pose on the average man whose resolved bones hold only
 * the named joints, each at rest one metre up, so a test controls which joints
 * the pose resolves.
 *
 * @param bones The joints the key pose resolves.
 * @returns The key pose.
 */
export async function meetingMeshKey(
  bones: readonly AutoMovieHumanoidBone[],
): Promise<IAutoMovieMotionHumanMeeting.IMeshKey> {
  const resolved: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const bone of bones)
    resolved[AutoMovieEngineBoneIndex[bone]] = {
      bone,
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition: { x: 0, y: 1, z: 0 },
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  return { body: await humanFixtureBody("m-average"), bones: resolved };
}
