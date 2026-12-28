/**
 * The lattice used for carrying a worn sheet on its support.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit) for the cell
 *   spacing. The two distances for a connected surface are estimates here.
 */
export const GARMENT_FOLLOW = {
  /** Keep binding findings in the terms of the garment request. */
  subject: "cloth",
  /** Edge of one lattice cell in metres. */
  cell: 0.022,
  /** Additional distance in metres allowed along the surface to a corner. */
  detour: 0.004,
  /** Radius in metres around a point for corners on its own surface. */
  home: 0.05,
} as const;
