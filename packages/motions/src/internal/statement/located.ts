import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { StatementDraft } from "./StatementDraft";
import { stated } from "./stated";

/** The statements at the source position of the act that they belong to. */
export function located(
  location: IAutoMovieCompilerLocation,
  drafts: readonly StatementDraft[],
): readonly IAutoMovieStagingStatement[] {
  return drafts.map(
    (draft: StatementDraft): IAutoMovieStagingStatement => ({ ...stated(draft), location }) as IAutoMovieStagingStatement,
  );
}
