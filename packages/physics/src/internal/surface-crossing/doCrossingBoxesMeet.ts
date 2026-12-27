/** Whether two boxes share a place, each told by its least and its greatest corner. */
export function doCrossingBoxesMeet(one: ArrayLike<number>, other: ArrayLike<number>): boolean {
  for (let axis: number = 0; axis < 3; ++axis)
    if (one[axis]! > other[axis + 3]! || other[axis]! > one[axis + 3]!) return false;
  return true;
}
