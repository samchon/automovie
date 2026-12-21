import type { IAutoMovieCompilerUndecided } from "@automovie/interface";

/** Certified outcome of conservative piecewise-linear nonlinear CCD. */
export type IConservativeNonlinearCcdResult =
  | {
      readonly status: "hit";
      /** Certified conservative time of impact in `[0, tmax]`. */
      readonly toi: number;
      /** Number of adaptive piece subdivisions performed. */
      readonly subdivisions: number;
    }
  | {
      readonly status: "clear";
      /** Number of adaptive piece subdivisions performed. */
      readonly subdivisions: number;
    }
  | {
      readonly status: "undecided";
      /** Typed G2 undecided verdict with measured interval witness. */
      readonly verdict: IAutoMovieCompilerUndecided;
      /** Number of adaptive piece subdivisions performed. */
      readonly subdivisions: number;
    };
