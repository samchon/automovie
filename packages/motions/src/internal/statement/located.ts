import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { StatementDraft } from "./StatementDraft";
import { stated } from "./stated";

/** The statements at the source position of the act that they belong to. */
export function located(
  location: IAutoMovieCompilerLocation | undefined,
  drafts: readonly StatementDraft[],
): readonly IAutoMovieStagingStatement[] {
  return drafts.map(
    (draft: StatementDraft): IAutoMovieStagingStatement =>
      stated(location === undefined && !("location" in draft) ? draft : { ...draft, location }) as IAutoMovieStagingStatement,
  );
}
