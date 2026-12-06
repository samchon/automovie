/**
 * The share of a swing over which the claim's rate and acceleration are
 * differenced: the second difference's rounding error, the reach solve's
 * nanometre root tolerance over `STEP^2`, stays near 1e-4 m per squared
 * share, far under the claim's own curvature (centimetres over a tenth of the
 * swing, about a metre per squared share), while its truncation error, of
 * order `STEP` times the claim's third derivative, stays as small.
 */
export const WALK_DESCENT_STEP: number = 4e-3;
