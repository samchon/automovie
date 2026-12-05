import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * A leg swung over a seat in joint space: the leg's fitted joints where it
 * leaves, where it lands and at the swing's middle, and the curve through them,
 * for a swing whose world trajectory leaves the leg's range. A world trajectory for a
 * leg swung over a saddle or a frame asks the ankle above and behind the hip,
 * past what the hip's extension and abduction let the leg reach, so the limb
 * fit pins the leg at its range and then drops to its numerical refinement, its
 * knee flipping as it leaves and returns to the closed form. Keyed in the
 * joints instead, as a swing is keyed in animation, the leg passes the middle
 * where the fit of the world trajectory put it, the nearest pose the range allows,
 * and every pose between the keys stays inside the range by construction. The
 * swing is keyed from the frame its foot has lifted off the floor to the
 * landing: a window opened where the trajectory first reaches the range takes its
 * first key from a trajectory already bent the wrong way (a knee lifted ahead under
 * a foot that is to pass behind), and seams the leg there. Up to the lift-off
 * the world trajectory is shown and the landing key is the law's own landing pose,
 * so the foot still lifts off and lands as the law sets it.
 */
/**
 * One leg's joints by bone, clinical degrees `[flexion, abduction, twist]`.
 */
export type IHumanSwungLegJoints = IAutoMovieMotionHumanPosture["joints"];
