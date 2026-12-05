import type { IPotteryThrowContact } from "./IPotteryThrowContact";

/**
 * The outer palm on the outside face, the inner on the inside.
 */
export const POTTERY_THROW_CONTACTS: readonly IPotteryThrowContact[] = [
  { side: "right", face: "outside" },
  { side: "left", face: "inside" },
];
