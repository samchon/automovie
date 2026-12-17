/**
 * The largest lip gap, over the interocular distance, that still reads as
 * closed lips.
 *
 * Eleven trained annotators placed the same Face Mesh vertices 2.56% of the
 * interocular distance apart on average, the distance between the midpoints
 * of the eye-corner segments (Kartynnik et al., Real-time Facial Surface
 * Geometry from Monocular Video on Mobile GPUs, arXiv:1907.06724, section 6).
 * Touching margins can therefore read apart by that much at each of their two
 * landmarks.
 */
export const PHOTO_LIP_CONTACT: number = 2 * 0.0256;
