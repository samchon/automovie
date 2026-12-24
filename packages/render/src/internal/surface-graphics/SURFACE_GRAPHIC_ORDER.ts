/**
 * The render order of a graphic's face; its layers follow it one by one. Far
 * below the default `0` of all that is sorted by depth, so every graphic draws
 * before any other blended mesh.
 */
export const SURFACE_GRAPHIC_ORDER: number = -1_000_000;
