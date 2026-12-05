import { createPercussionStrokeHeight } from "./createPercussionStrokeHeight";

/** The range shared by the mounted cymbal and side drum actions. */
export const PERCUSSION_STROKE_HEIGHT: ReturnType<typeof createPercussionStrokeHeight> =
  createPercussionStrokeHeight();
