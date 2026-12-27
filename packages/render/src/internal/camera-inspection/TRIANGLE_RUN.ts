/**
 * Consecutive drawn triangles that share one box before a ray tests them.
 *
 * Meshes list neighbours one after another, so a run is compact and the boxes
 * cost one pass over the buffer, where a tree would cost a sort of it.
 */
export const TRIANGLE_RUN: number = 64;
