/**
 * The least offset that clears, bisected between one that does not and one
 * that does; none where the two do not stand so.
 */
export function bisectCatchSphereHandOffset(
  signed: (offset: number) => number,
  within: number,
  beyond: number,
): number | undefined {
  let inside: number = within;
  let outside: number = beyond;
  if (signed(inside) >= 0 || signed(outside) < 0) return undefined;
  while (outside - inside > 1e-8) {
    const middle: number = (inside + outside) / 2;
    if (middle === inside || middle === outside) break;
    if (signed(middle) < 0) inside = middle;
    else outside = middle;
  }
  return outside;
}
