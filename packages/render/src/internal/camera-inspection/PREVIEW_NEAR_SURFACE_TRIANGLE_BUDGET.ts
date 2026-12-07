/**
 * Viewer-only cap, per painted frame, on the near-mesh triangles the
 * near-surface check reads. Not yet measured against a frame budget; it stays
 * a quarter of the near-clip allowance, since only meshes reaching inside the
 * distance pay.
 */
export const PREVIEW_NEAR_SURFACE_TRIANGLE_BUDGET: number = 50_000;
