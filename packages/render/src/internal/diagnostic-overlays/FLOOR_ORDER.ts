/**
 * The draw orders of the inspection planes that lie in the floor. They have the
 * same depth as the floor, so they come before what is sorted by depth above it.
 */
export const FLOOR_ORDER = { underlay: -2, grid: -1 } as const;
