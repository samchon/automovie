import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";

/*
 * A stepping gait's root lowering solved in preparation: the lowering that asks
 * for itself (`walkReachGround`) is the one quantity a read would search for,
 * so it is solved exactly at knots AutoKnots places (Vitenti et al. 2024,
 * arXiv:2412.13423; `prepareHumanSampledTrajectory`) with every swing's toe-off and
 * heel strike, where the stances it stands on change, a knot, and read between
 * those knots from a knot trajectory (`prepareHumanKnotTrajectory`, a minimum-jerk path
 * after Flash and Hogan 1985, J. Neurosci. 5(7):1688), no stretch knotted finer
 * than the display's frame grid (`HUMAN_ARM_TRAJECTORY_STEP`). A read
 * then places the stances under the lowered hips with no root search.
 */

/*
 * The lowering's tolerance, metres: the limb solver's place tolerance
 * (`HUMAN_ARM_TRAJECTORY_TOLERANCE`, a millimetre) the legs reach their
 * plants to.
 */
export const WALK_LOCOMOTE_LOWERING_TOLERANCE: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
