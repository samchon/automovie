import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { prepareHumanRangeLimit } from "../reach-range/prepareHumanRangeLimit";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";

/**
 * How far a posture's hips must move back along its yaw so that no planted
 * ankle bends past its dorsiflexion range over the flat feet.
 *
 * The ankle's bound is the one `prepareHumanTrunkCrouchRoom` reads: the sphere
 * of a thigh's radius about the knee `k` that the shank places at the ankle's
 * dorsiflexion limit, tilted from the vertical toward the foot's heading. Read
 * along the vertical, a hip joint is within the range above that sphere over
 * its disc, and beside the disc only behind the knee along the foot's heading;
 * below the sphere's top it sinks no further without the shank tilting past
 * the limit. Moving the hips back by `b` along the floor heading `h` (a unit,
 * horizontal) carries each hip joint `p` to `p - b h`, the pelvis turning
 * with the yaw alone, so with `u = p - k` its height `u_y` stays.
 *
 * - At or above the knee, the hip joint inside the sphere leaves it behind
 *   at the larger root of `|u - b h| = thigh`,
 *
 *   ```math
 *   b = u \cdot h + \sqrt{(u \cdot h)^2 + \mathrm{thigh}^2 - |u|^2},
 *   ```
 *
 *   where it stands over the disc on the sphere. A hip joint already outside
 *   it but ahead of the knee beside the disc comes within the range at the
 *   disc's edge or behind the knee, whichever is nearer.
 * - Below the knee, no point over the disc is within the range, so the hip
 *   joint must leave the disc's vertical cylinder behind the knee: the larger
 *   root of `|u_xz - b h| = thigh`, and no less than the retreat that puts it
 *   behind the knee.
 *
 * This is the bend lowering's law (`bendLowerRetreat`): the hips stay over
 * the ankle until the ankle caps the shank's tilt, then move back by the
 * thigh's tilt past the shank's. Here it is read over the planted feet's actual
 * placements, at the range table's limit the room reads. The knee's and the
 * hip's own bounds are left to the room, which reads the retreated posture.
 *
 * Parameter body: The body, whose thigh and shank lengths and hip joints are
 * read.
 * Parameter legs: The planted legs.
 * Returns: The reader, from a posture and the planted feet's placements, of
 * the least retreat, metres; 0 when every planted ankle is within its range,
 * and infinite when no retreat along the heading brings a hip joint behind its
 * knee.
 */
export function prepareHumanTrunkCrouchRetreat(
  body: IAutoMovieMotionHumanBody,
  legs: readonly AutoMovieHumanSide[],
): (
  posture: IAutoMovieMotionHumanPosture,
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
  >,
) => number {
  const { thigh, shank }: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  // Each planted leg's dorsiflexion limit, radians; a leg without a range
  // bounds nothing.
  const ranges: readonly { side: AutoMovieHumanSide; ankle: number }[] =
    legs.flatMap((side: AutoMovieHumanSide) => {
      const degrees: number | null = prepareHumanRangeLimit(`${side}Foot`)(
        "flexion",
      );
      return degrees === null
        ? []
        : [{ side, ankle: (degrees * Math.PI) / 180 }];
    });
  return (
    posture: IAutoMovieMotionHumanPosture,
    feet: Readonly<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
    >,
  ): number => {
    if (ranges.length === 0) return 0;
    const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipsOf(
      posture.root,
      humanPostureHeading(posture),
      posture.joints.hips,
    );
    const heading: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: posture.yaw,
    })({ x: 0, y: 0, z: 1 });
    let retreat: number = 0;
    for (const { side, ankle } of ranges) {
      const foot: IAutoMovieMotionHumanFoot.IPlacement = feet[side];
      const forward: IAutoMovieVector3 = prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: humanFootHeading(foot.rotation),
      })({ x: 0, y: 0, z: 1 });
      const knee: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        foot.ankle,
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(forward, shank * Math.sin(ankle)),
          { x: 0, y: shank * Math.cos(ankle), z: 0 },
        ),
      );
      const u: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        hips[side],
        knee,
      );
      const square: number = thigh * thigh;
      const across: number = u.x * u.x + u.z * u.z;
      const ahead: number = AutoMovieCoreVector3.dot(u, forward);
      // The room's own bound: above the sphere over its disc, or behind the
      // knee beside it.
      if (across <= square ? u.y >= Math.sqrt(square - across) : ahead < 0)
        continue;
      const along: number = AutoMovieCoreVector3.dot(u, heading);
      const behind: number = AutoMovieCoreVector3.dot(heading, forward);
      // The least retreat that brings the hip joint behind the knee.
      const clear: number =
        ahead < 0 ? 0 : behind > 0 ? ahead / behind : Infinity;
      // The retreats at which the hip joint crosses the vertical cylinder of
      // a thigh's radius about the knee.
      const wide: number = along * along + square - across;
      const needed: number =
        u.y < 0
          ? wide < 0
            ? clear
            : clear < along - Math.sqrt(wide)
              ? clear
              : Math.max(clear, along + Math.sqrt(wide))
          : across + u.y * u.y < square
            ? along + Math.sqrt(wide - u.y * u.y)
            : Math.min(
                wide >= 0 && along - Math.sqrt(wide) >= 0
                  ? along - Math.sqrt(wide)
                  : Infinity,
                clear,
              );
      retreat = Math.max(retreat, needed);
    }
    return retreat;
  };
}
