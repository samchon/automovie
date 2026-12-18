/** The repetitions by number, from 1. */
export function repetitionsOf(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index + 1);
}
