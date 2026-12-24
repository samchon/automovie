/**
 * Enclose groups of points in boxes along the axes of the world: least and greatest corner of each
 * group, six numbers.
 *
 * @param all Places of all points, three numbers each. Several lists give a box around all of them,
 *   such as the begin and the end of a way.
 * @param groups Numbers of the points of each group.
 * @param widths Metres by which the box of each group is wider on every side.
 */
export function boundPoints(
  all: readonly Float64Array[],
  groups: readonly ArrayLike<number>[],
  widths: ArrayLike<number>,
): Float64Array {
  const boxes: Float64Array = new Float64Array(6 * groups.length);
  for (const [group, points] of groups.entries())
    for (let axis: number = 0; axis < 3; ++axis) {
      let [least, most]: [number, number] = [Infinity, -Infinity];
      for (const places of all)
        for (let k: number = 0; k < points.length; ++k) {
          const value: number = places[3 * points[k] + axis];
          least = Math.min(least, value);
          most = Math.max(most, value);
        }
      boxes[6 * group + axis] = least - widths[group];
      boxes[6 * group + 3 + axis] = most + widths[group];
    }
  return boxes;
}
