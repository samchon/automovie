/**
 * Two lists in lexicographic order: entry by entry until two differ, a prefix
 * before what extends it, as C++'s `std::lexicographical_compare`
 * (llvm-project `llvmorg-20.1.0`,
 * `libcxx/include/__algorithm/lexicographical_compare.h`,
 * `__lexicographical_compare`).
 * Parameter a: The first list.
 * Parameter b: The second list.
 * Parameter compare: The order of entries.
 * Returns: -1 where `a` is first, 1 where `b` is, 0 where they are equal.
 */
export function compareLexicographic<T>(
  a: readonly T[],
  b: readonly T[],
  compare: (x: T, y: T) => number,
): number {
  const count: number = Math.min(a.length, b.length);
  for (let i: number = 0; i < count; ++i) {
    const order: number = compare(a[i]!, b[i]!);
    if (order !== 0) return order;
  }
  return a.length === b.length ? 0 : a.length < b.length ? -1 : 1;
}
