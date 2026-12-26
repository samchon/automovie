/**
 * Match Three's index-width selection, including its primitive restart value.
 *
 * @param vertices How many vertices the values name. So few that none of them has
 *   the restart value answer without a look at the values.
 * @reference [three.js](https://github.com/mrdoob/three.js): the choice of an index's
 * width
 */
export function needsUint32Index(
  values: ArrayLike<number> | null,
  vertices: number = Infinity,
): boolean {
  if (values === null || vertices <= 0xffff) return false;
  // https://github.com/mrdoob/three.js/blob/r187/src/utils.js#L61
  for (let offset: number = values.length - 1; offset >= 0; --offset)
    if (values[offset]! >= 0xffff) return true;
  return false;
}
