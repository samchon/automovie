import type { IAutoMovieStagingStatement } from "@automovie/interface";

import type { Unplaced } from "./Unplaced";

/** A statement whose source position the group of its builder adds. */
export type StatementDraft = Unplaced<IAutoMovieStagingStatement>;
