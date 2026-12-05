/**
 * The shares of the transport at which the first unit ends and the approach
 * unit starts (provisional: no located study gives the split of a two-unit
 * reach to grasp; the overlap of 0.3 of the transport keeps the approach unit
 * the longer one, 0.55 of the transport, as a reach to grasp's deceleration
 * phase is, McIntosh et al. 2018). The hand's turn also finishes by `start`.
 */
export const PREHENSION_APPROACH: Readonly<IAPPROACHItem> = {
  end: 0.75,
  start: 0.45,
};

/**
 * The record of `IAPPROACHItem`'s site.
 */
type IAPPROACHItem = { end: number; start: number };
