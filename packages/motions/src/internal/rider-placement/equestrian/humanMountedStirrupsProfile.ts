import type { IAutoMovieMotionHumanMounted } from "@automovie/interface";
import type { IHumanMountedStirrupsProfile } from "./IHumanMountedStirrupsProfile";

/**
 * The profile of an out-of-saddle seat (all provisional): the two-point
 * seat's socket 0.12 thighs over the saddle with the pelvis inclined 40
 * degrees, the crouch's 0.2 thighs with the pelvis inclined 55 degrees,
 * within the hip's flexion against the thighs' slope to the stirrups, and the
 * hips 0.5 thighs behind the stirrups; the hands take the reins a forearm up
 * toward the bit in the crouch, half a forearm in the two-point seat and 0.3
 * standing, the short reins of a rider out of the saddle, and standing at 20
 * degrees of knee flexion with the pelvis inclined 10; the ascent's light
 * seat half the two-point seat's clearance, 0.06 thighs, with the pelvis
 * inclined 45 degrees over the withers and the reins half a forearm up the
 * neck; the crouch keeps the pelvis fully level, as the jockey's crouch does
 * (Pfau et al. 2009), the two-point seat, standing and the ascent half
 * (provisional).
 * Parameter seat: An out-of-saddle seat kind.
 * Returns: Its profile.
 */
export function humanMountedStirrupsProfile(seat: IAutoMovieMotionHumanMounted.Seat): IHumanMountedStirrupsProfile {
  if (seat === "crouch")
    return { clear: 0.2, pitch: 55, back: 0.5, decouple: 1, reins: 1 };
  if (seat === "standing")
    return { knee: 20, pitch: 10, back: 0.05, decouple: 0.5, reins: 0.3 };
  if (seat === "ascent")
    return { clear: 0.06, pitch: 45, back: 0.25, decouple: 0.5, reins: 0.5 };
  return { clear: 0.12, pitch: 40, back: 0.25, decouple: 0.5, reins: 0.5 };
}
