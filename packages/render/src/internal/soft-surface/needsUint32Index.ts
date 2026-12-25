/**
 * Match Three's index-width selection, including its primitive restart value.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the choice of an index's
 * width
 */
export function needsUint32Index(values: ArrayLike<number> | null): boolean {
  if (values === null) return false;
  // https://github.com/mrdoob/three.js/blob/r187/src/utils.js#L61
  for (let offset: number = values.length - 1; offset >= 0; --offset)
    if (values[offset]! >= 0xffff) return true;
  return false;
}
