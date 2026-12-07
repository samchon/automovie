import type { IPrepareHumanSampledTrajectoryProps } from "./IPrepareHumanSampledTrajectoryProps";

export interface IPrepareHumanSampledTracksSampledTrack<
  T,
> extends Omit<IPrepareHumanSampledTrajectoryProps, "sample"> {
  value(state: T): number[];
}
