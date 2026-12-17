import type { IAutoMovieExportSelection } from "@automovie/interface";

import { exportExpression } from "./exportExpression";

/** Select the edited actor and its slide through the CLI. */
export const expressionRequest: IAutoMovieExportSelection = exportExpression.exportRequest;
