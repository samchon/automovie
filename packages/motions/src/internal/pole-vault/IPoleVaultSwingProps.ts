import type { AutoMovieEngineMotionPlantedSpring } from "@automovie/engine";

/** The spring input with run speed for a refusal and stiffness supplied by the shared response. */
export interface IPoleVaultSwingProps extends Omit<
  AutoMovieEngineMotionPlantedSpring.IProps,
  "stiffness"
> {
  /** The approach speed, metres per second, for a refusal. */
  run: number;
}
