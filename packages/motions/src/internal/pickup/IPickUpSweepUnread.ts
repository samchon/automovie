/** The instant at which a pickup sweep could not read the body. */
export interface IPickUpSweepUnread {
  /** The variant's tag. */
  type: "unread";

  /** The instant, seconds. */
  time: number;
}
