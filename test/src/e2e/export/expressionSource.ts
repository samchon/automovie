import type { IAutoMovieExportSource } from "@automovie/interface";

import { exportExpression } from "./exportExpression";

/** Acquire the same edited generation used by native recipients. */
export const expressionSource: IAutoMovieExportSource = exportExpression.exportSource;
