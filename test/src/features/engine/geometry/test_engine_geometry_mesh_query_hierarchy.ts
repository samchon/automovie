import { test_engine_geometry_mesh_query_hierarchy as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_query_hierarchy.test";

/**
 * `buildMeshQueryHierarchy(entries)` splits boxes at the median of their
 * centres along the node's widest axis (x before y before z on ties, stable
 * among equal centres) down to leaves of at most 12, every node enclosing its
 * entries; `refitMeshQueryHierarchy(tree, replace)` keeps that partition with
 * replaced entries and recomputed boxes.
 *
 * Every tree is compared as its whole expected record (leaf `{ type, low, high,
 * triangles }`, branch `{ type, low, high, left, right }`) through its JSON
 * form, so the `type` discriminator is pinned with the topology.
 *
 * Fixture: box k spans [k - 2, k - 1] along one axis and [-2, -1] on the
 * others.
 *
 * Scenarios:
 *
 * 1. Up to 12 entries are one leaf of the entries with their exact extrema; none
 *    gives the +-Infinity sentinels; the leaf holds the caller's own array (a
 *    later push shows in it).
 * 2. Thirteen boxes given in descending order along x, y or z become a branch of
 *    the 6 lowest and the 7 highest, each leaf in ascending order.
 * 3. Thirteen boxes of one extent keep input order; boxes whose x and y widths tie
 *    split along x.
 * 4. Twenty-five boxes along z recurse two levels, every identity kept in order,
 *    the root spanning [-2, 23] in z.
 * 5. Refitting the 13-box tree with every box moved +10 in x keeps the partition
 *    with recomputed boxes, the root now [8, 21] in x, even when the branch
 *    also carries a stray `triangles` field that presence-based dispatch would
 *    read as a leaf.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names median partition, axis and centre ties, leaf size, enclosure and refit ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Builds small slab hierarchies along each axis, compares whole topology records and refits moved boxes without repartitioning.
 * @evidence contracts/development/testing.md#independent-expectations Sorted centres fix the 6/7 split of 13 entries. A declared tie uses x before y. A translation by 10 changes the enclosing x interval from [−2, 11] to [8, 21].
 */
export function test_engine_geometry_mesh_query_hierarchy(): void {
  verify();
}
