/**
 * Viewer-only cap, per painted frame and shared by its subjects, on candidate
 * triangles before each subject's at-most-nine-ray occlusion check.
 */
export const PREVIEW_RAY_TRIANGLE_BUDGET: number = 3_000;
