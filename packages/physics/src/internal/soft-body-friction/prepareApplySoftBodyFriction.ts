import type { IAutoMovieApplySoftBodyFriction } from "@automovie/interface";

/**
 * Prepare Coulomb friction for one particle a collider has just pushed out,
 * in place: the position-based friction of Macklin, Müller, Chentanez and Kim
 * 2014 ("Unified particle physics for real-time applications", ACM TOG
 * 33(4):153, section 6.1), with one coefficient for sticking and sliding.
 *
 * The collider's push (the predicted position after contact projection less
 * the one before it) gives the contact normal and the penetration depth d.
 * The particle's travel over the step (its predicted position less its
 * position at the step's start) is split into its part along the normal and
 * its tangential part t. A tangential travel shorter than mu d is removed
 * entirely, so the particle sticks; a longer one is shortened by mu d, so it
 * slides against a force bounded by mu times the normal one. The collider is
 * taken as still over the step: a static collider is, and a moving body
 * capsule's own travel is not subtracted, so friction against a moving limb
 * drags the cloth toward rest rather than along with the limb.
 */
export function prepareApplySoftBodyFriction(
  friction: number,
): (
  moment: Omit<IAutoMovieApplySoftBodyFriction.IProps, "friction">,
) => void {
  return (
    moment: Omit<IAutoMovieApplySoftBodyFriction.IProps, "friction">,
  ): void => {
    if (friction === 0) return;
    const { predicted, position, before }: typeof moment = moment;
    const base: number = moment.particle * 3;
    const px: number = predicted[base] - before[0];
    const py: number = predicted[base + 1] - before[1];
    const pz: number = predicted[base + 2] - before[2];
    const depth: number = Math.hypot(px, py, pz);
    if (depth === 0) return;
    const nx: number = px / depth;
    const ny: number = py / depth;
    const nz: number = pz / depth;
    const vx: number = predicted[base] - position[base];
    const vy: number = predicted[base + 1] - position[base + 1];
    const vz: number = predicted[base + 2] - position[base + 2];
    const along: number = vx * nx + vy * ny + vz * nz;
    const tx: number = vx - along * nx;
    const ty: number = vy - along * ny;
    const tz: number = vz - along * nz;
    const slide: number = Math.hypot(tx, ty, tz);
    if (slide === 0) return;
    const limit: number = friction * depth;
    const keep: number = slide < limit ? 1 : limit / slide;
    predicted[base] -= keep * tx;
    predicted[base + 1] -= keep * ty;
    predicted[base + 2] -= keep * tz;
  };
}
