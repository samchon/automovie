/** Name a pair of parts alike, whichever of the two comes first. */
export function collisionPairKey(first: string, second: string): string {
  return first < second
    ? `${first}\u0000${second}`
    : `${second}\u0000${first}`;
}
