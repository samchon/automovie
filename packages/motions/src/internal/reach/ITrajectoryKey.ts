/**
 * One instant a trajectory's goal is keyed at.
 */
export interface ITrajectoryKey {
  time: number;
  type: "stop" | "pass";
}
