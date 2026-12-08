/**
 * Least pairwise |q_k . q_l| the joint-only sphere accepts; below it the bound
 * is too loose and the vertices decide.
 *
 * Dual quaternion blending divides the blended dual quaternion by the norm of
 * its real part (Kavan, Collins, Žára and O'Sullivan, "Geometric Skinning with
 * Approximate Dual Quaternion Blending", 2008, §4), so a joint's displacement
 * grows by `1 / |b_0|`. With hemisphere-aligned unit rotations and weights
 * summing to one, `|b_0|^2 = Σ w_k w_l (q_k . q_l)`; for two influences it is
 * `w_a^2 + w_b^2 + 2 w_a w_b |q_a . q_b| >= (1 + m) / 2`, so `|b_0| >= m` and
 * the radius's `spread / m` bounds the growth. This value is a cost policy, not
 * a property of the blend: at `m = 1/4` that growth is capped at 4 times the
 * joint spread, beyond which the sphere is looser than reading the vertices.
 */
export const SKIN_ENVELOPE_MINIMUM_ALIGNMENT: number = 0.25;
