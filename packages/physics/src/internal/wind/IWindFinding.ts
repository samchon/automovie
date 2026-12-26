import type { IAutoMovieGeometryKernelError } from "@automovie/geometry";

/** What is wrong with a stated wind or beam or was assumed of it, beside the answer that is given all the same. */
export type IWindFinding = IAutoMovieGeometryKernelError<"wind" | "beam">;
