import type {
  IAutoMovieCompilerUndecided,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/** Certified outcome of rotational nonlinear shape casting. */
export type ICastShapesNonlinearResult =
  | {
      readonly status: "hit";
      /** Time of impact in `[startTime, endTime]`. */
      readonly toi: number;
      /** Witness point on shape 1 in shape 1's local frame. */
      readonly witness1: Vector;
      /** Witness point on shape 2 in shape 2's local frame. */
      readonly witness2: Vector;
      /** Unit contact normal in shape 1's local frame. */
      readonly normal1: Vector;
      /** Unit contact normal in shape 2's local frame. */
      readonly normal2: Vector;
      /** Outer conservative-advancement iterations executed. */
      readonly iterations: number;
    }
  | {
      readonly status: "clear";
      /** Outer conservative-advancement iterations executed. */
      readonly iterations: number;
    }
  | {
      readonly status: "undecided";
      /** Typed G2 undecided verdict with measured witness. */
      readonly verdict: IAutoMovieCompilerUndecided;
      /** Outer conservative-advancement iterations executed. */
      readonly iterations: number;
    };
