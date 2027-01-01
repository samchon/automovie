/**
 * Corners of hulls turned into an anchor link, kept while their pose is held: by the places of the
 * pose, the hull, the link that carries it and the anchor, four numbers per corner: its place and the
 * scale of its rounding. The radii follow these rows in corner order.
 * Links that share their solids share the hull, so the link is part of the key.
 * The places of a kept pose do not change.
 */
export type ITurnedHulls = WeakMap<Float64Array, Map<Float64Array, Map<number, Map<number, Float64Array>>>>;
