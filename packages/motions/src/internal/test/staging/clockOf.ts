import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

/** Keep the nested moments and their scopes so an act's clock can play without its bodies. */
export function clockOf(group: IAutoMovieStagingGroup): IAutoMovieStagingGroup {
  return {
    ...group,
    statements: group.statements.flatMap((one): readonly IAutoMovieStagingStatement[] =>
      one.type === "group" ? [clockOf(one)] : one.type === "instant" ? [one] : []),
  };
}
