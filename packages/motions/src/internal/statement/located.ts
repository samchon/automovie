import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { StatementDraft } from "./StatementDraft";
import { stated } from "./stated";

/** A fresh list of statements at the source position of their act. */
export function located(
  location: IAutoMovieCompilerLocation | undefined,
  drafts: readonly StatementDraft[],
): IAutoMovieStagingStatement[] {
  return drafts.map(
    (draft: StatementDraft): IAutoMovieStagingStatement =>
      stated(location === undefined && !("location" in draft) ? draft : { ...draft, location }) as IAutoMovieStagingStatement,
  );
}
