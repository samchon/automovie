import { test_engine_kinematics_resolve_momentum_rates as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_resolve_momentum_rates.test";

/**
 * Instantaneous centroidal momentum from explicit SI bone-origin derivatives.
 *
 * Scenarios:
 *
 * 1. One 2 kg part at local x=1 m, with bone-origin v=(7,0,0) m/s, omega=(0,0,5)
 *    rad/s and principal inertia (2,3,4) kg m squared, has COM velocity
 *    (7,5,0), P=(14,10,0) and H=(0,0,20).
 * 2. Two 3 kg point masses at x=+-2 m, moving at v_y=+-4 m/s, have P=0 and H_z=48
 *    kg m squared/s. A common position shift (13,17,-19) m and velocity
 *    (5,-7,11) m/s preserve H and give P=(30,-42,66), distinguishing frame
 *    translation from orbital motion. Applying the same shifts to the spinning
 *    single part gives P=(24,-4,22), H_z=20 and COM=(14,17,-19), so an absolute
 *    part position cannot substitute for its offset from the translated bone
 *    origin.
 * 3. Halving every supplied rate halves P and H; multiplying both mass and
 *    principal inertia by four multiplies P and H by four while leaving the COM
 *    and its velocity unchanged.
 * 4. Turning the anisotropic part's local principal frame 90 degrees about z makes
 *    common-frame omega=(1,0,0) produce H=(3,0,0), with no linear motion.
 *    Turning its bone instead gives the same spin; its now y-directed COM
 *    offset gives COM velocity z=1 m/s and P_z=2 kg m/s.
 * 5. An additional zero-mass part with I_z=2 and omega_z=3 contributes spin H_z=6
 *    without changing the existing mass, COM or P.
 * 6. Missing bones or rates, nonpositive total mass and inconsistent ordered
 *    part counts, part masses or total mass throw.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers instantaneous linear and angular momentum, frame shifts, anisotropic inertia, zero-mass spin and malformed quantities.
 * @evidence contracts/development/testing.md#behavioral-verification Calls prepareResolveAutoMovieMomentumRates with named posed bodies and explicit SI bone-origin derivatives, then exercises invalid body and rates data.
 * @evidence contracts/development/testing.md#independent-expectations The written cross products determine the lever-arm terms and the opposite point-mass motions give angular momentum 48 with zero net linear motion. Known translations, scale factors and inertia axes distinguish each independent contribution.
 */
export function test_engine_kinematics_resolve_momentum_rates(): void {
  verify();
}
