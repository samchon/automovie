/**
 * Viewer-only cap, per painted frame and shared by its subjects, on drawn
 * triangles the near-plane clip and then the frame-edge cut examine. Only
 * meshes whose box reaches in front of the near plane in view pay for the
 * first, and only subjects whose bounds cross a side of the frame for the
 * second.
 */
export const PREVIEW_NEAR_CLIP_TRIANGLE_BUDGET: number = 200_000;
