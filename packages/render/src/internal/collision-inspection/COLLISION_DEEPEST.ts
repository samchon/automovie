/**
 * How near the deepest point of a segment inside a convex solid is located,
 * metres along the segment: a tenth of a millimetre, below any depth a camera
 * reads, where 48 thirds had located it to nanometres.
 */
export const COLLISION_DEEPEST: number = 1e-4;
