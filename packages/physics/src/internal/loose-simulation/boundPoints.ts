/**
 * Enclose groups of points in boxes along the axes of the world: least and greatest corner of each
 * group, six numbers.
 *
 * @param all Places of all points, three numbers each. Several lists give a box around all of them,
 *   such as the begin and the end of a way.
 * @param groups Numbers of the points of each group.
 * @param widths Metres by which the box of each group is wider on every side.
 * @param boxes Reuse these boxes when supplied.
 * @param changed Only these groups need fresh bounds on a partial refit.
 */
export function boundPoints(
  all: readonly Float64Array[],
  groups: readonly ArrayLike<number>[],
  widths: ArrayLike<number>,
  boxes: Float64Array = new Float64Array(6 * groups.length),
  changed?: readonly number[],
): Float64Array {
  const count = changed?.length ?? groups.length;
  for (let i = 0; i < count; ++i) {
    const group = changed ? changed[i]! : i;
    const points = groups[group]!;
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
  }
  return boxes;
}
