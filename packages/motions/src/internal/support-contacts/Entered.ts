import type { INamed } from "./INamed";

/**
 * A contact the entry may hold: held outright, named and still to be compared,
 * or not held.
 */
export type Entered = true | INamed | undefined;
