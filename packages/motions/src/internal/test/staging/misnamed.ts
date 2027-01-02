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
  // Inspect a cycle's declared members just once per scope reached by a pass.
  // Two owners of the same name make the reference ambiguous.
  type Member = { readonly statement: IAutoMovieStagingStatement; readonly count: number | undefined };
  type PassNames = Map<string, Member | null>;
  let passesByScope: Map<IScope["statements"], PassNames> | undefined;
  function passNames(statements: IScope["statements"]): PassNames {
    const known = passesByScope?.get(statements);
    if (known) return known;
    const result: PassNames = new Map();
    for (const one of statements)
      if (one.type === "cycle")
        for (const member of one.members)
          for (const each of member.statements)
            result.set(each.id, result.has(each.id) ? null : {
              statement: each, count: one.until.type === "passes" ? one.until.count : undefined,
            });
    passesByScope ??= new Map();
    passesByScope.set(statements, result);
    return result;
  }

  /** The first step owned by a cycle selects the pass. Groups can stand on either side. */
  function passes(name: string, pass: unknown, around: readonly IScope[]): boolean {
    if (typeof pass !== "number" || !Number.isInteger(pass)) return false;
    const { scopes, path } = scopesOfName(name, around);
    let within = scopes;
    for (let index = 0; index < path.length; ++index) {
      const step = path[index]!;
      let owner: Member | undefined;
      for (const { statements } of within) {
        const candidate = passNames(statements).get(step);
        if (candidate === undefined) continue;
        if (candidate === null || owner !== undefined) return false;
        owner = candidate;
      }
      if (owner) {
        // Only a fixed pass count is known before the staging clock runs.
        if (owner.count !== undefined && (pass < -owner.count || pass >= owner.count)) return false;
        return descend(owner.statement, path, index + 1);
      }
      const group = among(within, step);
      if (group?.type !== "group") return false;
      within = [{ statements: statementsOf(group) }];
    }
    return false;
  }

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

  function names(value: unknown, around: readonly IScope[], insideCycle = false): void {
    if (typeof value !== "object" || value === null) return;
    const { type, id, pass, statement, relation, without, every } = value as Readonly<Record<string, unknown>>;
    if (type === "instant" && typeof id === "string" && !(pass === undefined ? (stands(id, around) || (insideCycle && passes(id, 0, around))) : passes(id, pass, around))) faults.push(id);
    for (const name of [statement, relation, ...(Array.isArray(without) ? without : [])])
      if (typeof name === "string" && !stands(name, around)) faults.push(name);
    if (typeof every === "string" && !stands(every, around)) faults.push(every);
    const nextInside = insideCycle || (typeof every === "string" && stands(every, around));
    for (const inner of Object.values(value)) names(inner, around, nextInside);
  }

  for (const one of statements) walk(one, [{ statements }], []);
  return faults;
}

/** Whether a name leads to a statement. */
function stands(name: string, around: readonly IScope[]): boolean {
  const { scopes, path } = scopesOfName(name, around);
  const first = among(scopes, path[0]);
  return first !== undefined && descend(first, path, 1);
}

function among(scopes: readonly IScope[], id: string | undefined): IAutoMovieStagingStatement | undefined {
  for (const { statements } of scopes) {
    const found = statements.find((one) => one.id === id);
    if (found) return found;
  }
  return undefined;
}

function descend(first: IAutoMovieStagingStatement, path: readonly string[], index: number): boolean {
  let found = first;
  for (; index < path.length; ++index) {
    if (found.type !== "group") return false;
    const next = statementsOf(found).find((one) => one.id === path[index]);
    if (!next) return false;
    found = next;
  }
  return true;
}

/** What a group states, with the end that its tracks or control run add. */
function statementsOf({ statements, tracks, run }: IAutoMovieStagingGroup): readonly IAutoMovieStagingStatement[] {
  const extra: IAutoMovieStagingStatement[] = [];
  if (tracks !== undefined) extra.push({ type: "instant", id: tracks.end });
  if (run !== undefined) extra.push({ type: "instant", id: run.end });
  return extra.length === 0 ? statements : [...statements, ...extra];
}
