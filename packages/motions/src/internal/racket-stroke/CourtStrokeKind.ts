import type { AutoMovieMotionHumanRacketStroke } from "@automovie/interface";

import type { VolleyballKind } from "./court-stroke-kind/VolleyballKind";

/**
 * Strokes and contacts made by either the hand or a held racket.
 *
 * Only volleyball contacts participate from the set of ball-sport actions.
 */
export type CourtStrokeKind = AutoMovieMotionHumanRacketStroke | VolleyballKind;
