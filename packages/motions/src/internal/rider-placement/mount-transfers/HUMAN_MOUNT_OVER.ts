/**
 * Where the ankle of a leg swung over a seat sat astride passes, thigh
 * lengths above and behind the seated socket (provisional).
 */
export const HUMAN_MOUNT_OVER: Readonly<IOVERItem> = {
  above: 0.6,
  behind: 0.8,
};

/**
 * The record of `IOVERItem`'s site.
 */
type IOVERItem = { above: number; behind: number };
