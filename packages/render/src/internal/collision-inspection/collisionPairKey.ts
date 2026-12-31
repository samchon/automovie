/** Prefix the first path's UTF-16 length so every code unit is legal in either path. */
export function collisionPairKey(first: string, second: string): string {
  return first < second
    ? `${first.length}:${first}${second}`
    : `${second.length}:${second}${first}`;
}
