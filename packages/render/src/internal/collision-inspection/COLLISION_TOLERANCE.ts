/**
 * Metres up to which two bodies of a placed scene only touch.
 *
 * It is one length for every scene, wherever it stands and however it is drawn. The engines
 * accept far more, 0.001 m for a body at rest (Drake) and 0.02 m between rigid bodies (Jolt).
 * This check has to find what goes through a sheet of a tenth of a millimetre, whose middle is
 * 0.00005 m deep, so it takes a fifth of that. The vertices of a body are stored in single
 * precision in its own frame, and that rounding stays below this length up to a size of 160 m.
 */
export const COLLISION_TOLERANCE: number = 0.00001;
