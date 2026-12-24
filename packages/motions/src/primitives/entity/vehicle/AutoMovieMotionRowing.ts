import type {
  IAutoMovieMotionGuideTrajectory,
  IAutoMovieMotionMovementVehicle,
  IAutoMovieMotionRowing,
} from "@automovie/interface";

import { AutoMovieMotionVehicle } from "./AutoMovieMotionVehicle";

/** Row a declared hull on its course, with one stroke shared by its crew. */
export namespace AutoMovieMotionRowing {
  export interface IRowed extends Pick<
    IAutoMovieMotionGuideTrajectory,
    "trajectory" | "surface"
  > {
    /** The model supplies the oarlocks, blades and seats. */
    readonly model: IAutoMovieMotionMovementVehicle["model"];
  }

  export interface IPull extends IRowed {
    /** Supply the fixed-seat stroke explicitly. No measured default is available. */
    readonly stroke: Omit<IAutoMovieMotionRowing, "slide"> & { readonly slide?: never };
  }

  export interface IScull extends IRowed {
    /** The drive and recovery shares control the sliding seats. */
    readonly stroke: Required<IAutoMovieMotionRowing>;
  }

  /** Pull from a fixed thwart. Each catch opens a stroke. */
  export function pull(props: IPull): IAutoMovieMotionMovementVehicle {
    const { stroke, ...course } = props;
    return AutoMovieMotionVehicle.drive({ ...course, rowing: stroke });
  }

  /** Slide the crew's seats in time with their oars. */
  export function scull(props: IScull): IAutoMovieMotionMovementVehicle {
    const { stroke, ...course } = props;
    return AutoMovieMotionVehicle.drive({ ...course, rowing: stroke });
  }
}
