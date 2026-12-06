/**
 * Projected-size detail level for an individually performed polygon actor.
 *
 * - `full`: all emitted bones including the 32 finger and toe modules at full
 *   prepared frame rate.
 * - `body`: drops finger and toe modules and bone rows so each hand and foot
 *   draws as one rigid part in its rest grip at full frame rate.
 * - `distant`: drops finger and toe modules and reduces prepared row rate,
 *   interpolating between coarser instants as Unreal's Update Rate
 *   Optimization and Skeletal Mesh LOD bone reduction do.
 */
export type PolygonTrackDetailLevel = "full" | "body" | "distant";
