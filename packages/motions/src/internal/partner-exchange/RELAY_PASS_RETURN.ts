/**
 * The outgoing wrist's place from the shoulder, shares of the arm: down and
 * behind (provisional, the upsweep).
 */
export const RELAY_PASS_RETURN: Readonly<IBACKItem> = {
  down: 0.75,
  back: 0.5,
};

/**
 * The record of `IBACKItem`'s site.
 */
type IBACKItem = { down: number; back: number };
