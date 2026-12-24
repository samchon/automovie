/** What a camera check reports that the time of the frame did not reach. */
export const NOT_REACHED = {
  type: "deferred",
  code: "time-limit",
  reason: "The time of this frame was used up before this check.",
} as const;
