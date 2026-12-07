import type { prepareFixedSeatWorkingPostures } from "./prepareFixedSeatWorkingPostures";

/**
 * The working-seat designer for one ride: it yields the candidate postures of
 * one raw authoring and carrier frame.
 */
export type WorkingSeatRideDesign = NonNullable<
  ReturnType<ReturnType<typeof prepareFixedSeatWorkingPostures>>
>;
