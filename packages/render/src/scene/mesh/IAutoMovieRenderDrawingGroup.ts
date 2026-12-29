/**
 * Disjoint drawing-group provenance emitted for keyed extrusion paint zones
 * and named-face layers (#8822).
 *
 * Maps each compiled scene part chunk back to its logical owning occurrence,
 * generating face or paint zone, resolved material, and optional clipped
 * surface-metre UV band.
 */
export interface IAutoMovieRenderDrawingGroup {
  /** Compiled scene part identifier carrying this group's triangles. */
  readonly partId: string;

  /** Logical owning occurrence path shared by all disjoint chunks of one part. */
  readonly occurrence: readonly string[];

  /** Generating face or keyed segment name (`null` for the residual base group). */
  readonly face: string | null;

  /** Resolved extrusion paint-zone identifier, when sourced from `paintZones`. */
  readonly zoneId?: string;

  /** Material identifier bound to this group in `model.materials`. */
  readonly material: string | null;

  /**
   * Optional clipped UV band `[minMeters, maxMeters]` along the chart's
   * secondary axis. Texture coverage outside this band is clipped cleanly
   * without smearing edge texels.
   */
  readonly band?: readonly [number, number];
}
