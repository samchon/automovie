/**
 * Where a detector or a mesh keeps each named site.
 *
 * A site is the mean of the points listed, so a midline contact between two
 * margins needs no vertex of its own.
 */
export type IFaceSiteTable = Readonly<Record<string, readonly number[]>>;
