/**
 * One keyed second.
 */
export interface IInfluenceKeyTime {
  /**
   * Whether the change rests here or passes through.
   */
  type: "stop" | "pass";

  /**
   * The motion's second.
   */
  time: number;
}
