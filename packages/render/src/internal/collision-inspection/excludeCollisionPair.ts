/** Leave a pair of identities out of the check, from both sides. */
export function excludeCollisionPair(
  exclusions: Map<string, Set<string>>,
  first: string,
  second: string,
): void {
  for (const [from, to] of [
    [first, second],
    [second, first],
  ] as const) {
    const others: Set<string> | undefined = exclusions.get(from);
    if (others === undefined) exclusions.set(from, new Set([to]));
    else others.add(to);
  }
}
