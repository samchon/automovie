import type {
  IAutoMovieMotionMovementFluid,
  IAutoMovieMotionMovementSurface,
  IAutoMovieWaterSurfaceGerstner,
  IAutoMovieWaterSurfaceSea,
} from "@automovie/interface";

/** Moving water surfaces. */
export namespace AutoMovieMotionWave {
  /** A water patch and its start on the film clock. */
  export type ISpray = Omit<IAutoMovieMotionMovementFluid, "type">;

  /**
   * Stage deep-water waves from authored Gerstner components or a seeded wind
   * sea. Coordinates and heights are in metres, with +Y up.
   */
  export function ocean(
    surface: IAutoMovieWaterSurfaceGerstner | IAutoMovieWaterSurfaceSea,
  ): IAutoMovieMotionMovementSurface {
    return { type: "surface", displacement: surface };
  }

  /** Advance a placed water patch from a cue with its decorative spray. */
  export function spray(props: ISpray): IAutoMovieMotionMovementFluid {
    return { type: "fluid", ...props };
  }
}
