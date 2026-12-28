import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { scopesOfName } from "./scopesOfName";

/** What stands beside each other, with the label that its names carry. */
interface IScope {
  readonly label?: string | undefined;
  readonly statements: readonly IAutoMovieStagingStatement[];
}

/**
 * Names in statements that mean nothing where they stand, and builders that stand in one with the
 * same label, where a name of the outer one would mean that of the inner.
 *
 * A builder that writes a name of its own without its label is found by the first of both, because
 * a plain name passes by everything that a builder states.
 */
export function misnamed(statements: readonly IAutoMovieStagingStatement[]): readonly string[] {
  const faults: string[] = [];

  /** The builders around, but for those whose choice holds what the author states. */
  function walk(one: IAutoMovieStagingStatement, around: readonly IScope[], builders: readonly string[]): void {
    switch (one.type) {
      case "group": {
        const { statements: _inner, tracks: _tracks, label, id, ...others } = one;
        const inner = statementsOf(one);
        const own: boolean = id === "way" && around[0]?.label === label;
        if (label !== undefined && !own && builders.includes(label)) faults.push(`${id} stands in another ${label}`);
        const scopes: readonly IScope[] = [{ label, statements: inner }, ...around];
        // A group reads its end and its couplings from inside.
        names(others, scopes);
        for (const each of inner) walk(each, scopes, label === undefined ? builders : [label, ...builders]);
        return;
      }
      case "cycle": {
        const { members, label, id: _id, ...others } = one;
        names(others, around);
        const scopes: readonly IScope[] = [{ label, statements: members.flatMap((member) => member.statements) }, ...around];
        for (const { statements: inner, ...member } of members) {
          names(member, around);
          for (const each of inner) walk(each, scopes, builders);
        }
        return;
      }
      case "choice": {
        const { groups, id: _id, ...others } = one;
        names(others, around);
        for (const { statements: inner, when } of groups) {
          names(when, around);
          for (const each of inner) walk(each, [{ statements: inner }, ...around], []);
        }
        return;
      }
      default: {
        const { id: _id, type: _type, ...others } = one;
        names(others, around);
      }
    }
  }

  function names(value: unknown, around: readonly IScope[]): void {
    if (typeof value !== "object" || value === null) return;
    const { type, id, pass, statement, relation, without } = value as Readonly<Record<string, unknown>>;
    if (type === "instant" && typeof id === "string" && !(pass === undefined ? stands(id, around) : passes(id, around))) faults.push(id);
    for (const name of [statement, relation, ...(Array.isArray(without) ? without : [])])
      if (typeof name === "string" && !stands(name, around)) faults.push(name);
    for (const inner of Object.values(value)) names(inner, around);
  }

  for (const one of statements) walk(one, [{ statements }], []);
  return faults;
}

/** Whether a name leads to a statement. */
function stands(name: string, around: readonly IScope[]): boolean {
  const { scopes, path: [first, ...others] } = scopesOfName(name, around);
  const among = (own: readonly IAutoMovieStagingStatement[], id: string | undefined): IAutoMovieStagingStatement | undefined => own.find((one) => one.id === id);
  let found: IAutoMovieStagingStatement | undefined = scopes.map(({ statements }) => among(statements, first)).find((one) => one !== undefined);
  for (const step of others) found = found?.type === "group" ? among(statementsOf(found), step) : undefined;
  return found !== undefined;
}

/** What a group states, with the end that its tracks add. */
function statementsOf({ statements, tracks }: IAutoMovieStagingGroup): readonly IAutoMovieStagingStatement[] {
  return tracks === undefined ? statements : [...statements, { type: "instant", id: tracks.end }];
}

/** Whether a cycle in reach has a statement of that name in its passes. */
function passes(name: string, around: readonly IScope[]): boolean {
  const { scopes, path: [first] } = scopesOfName(name, around);
  return scopes.some(({ statements }) =>
    statements.some((one) => one.type === "cycle" && one.members.some((member) => member.statements.some(({ id }) => id === first))));
}
