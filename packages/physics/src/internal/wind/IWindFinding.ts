import type { IAutoMovieGeometryKernelError } from "@automovie/geometry";

/** What is wrong with a stated wind or beam, beside the answer that is given all the same. */
export type IWindFinding = IAutoMovieGeometryKernelError<"gusts" | "branch">;
